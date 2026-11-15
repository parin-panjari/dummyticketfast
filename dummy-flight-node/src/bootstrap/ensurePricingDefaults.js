const Currency = require("../models/pricing/currency");
const Product = require("../models/pricing/product");
const Price = require("../models/pricing/price");
const PricingSettings = require("../models/pricing/settings");
const logger = require("../config/logger");
const config = require("../config");

const CURRENCIES = [
  { code: "INR", name: "Indian Rupee", symbol: "₹", decimals: 2 },
  { code: "USD", name: "US Dollar", symbol: "$", decimals: 2 },
  { code: "GBP", name: "British Pound", symbol: "£", decimals: 2 },
  { code: "EUR", name: "Euro", symbol: "€", decimals: 2 },
  { code: "AED", name: "UAE Dirham", symbol: "AED", decimals: 2 },
  { code: "AUD", name: "Australian Dollar", symbol: "A$", decimals: 2 },
  { code: "CAD", name: "Canadian Dollar", symbol: "C$", decimals: 2 },
];

const DEFAULT_PRODUCTS = [
  {
    key: "oneway",
    name: "One-way reservation",
    description: "A verifiable one-way flight reservation with a confirmed PNR.",
    perPassenger: true,
    sortOrder: 1,
    priceMinor: { INR: 2500, USD: 100, GBP: 100, EUR: 100, AED: 100, AUD: 100, CAD: 100 },
  },
  {
    key: "roundtrip",
    name: "Round-trip reservation",
    description: "A verifiable return flight reservation with a confirmed PNR.",
    perPassenger: true,
    sortOrder: 2,
    priceMinor: { INR: 2500, USD: 100, GBP: 100, EUR: 100, AED: 100, AUD: 100, CAD: 100 },
  },
  {
    key: "hotel",
    name: "Hotel reservation",
    description: "A verifiable hotel booking confirmation for visa and travel proof.",
    perPassenger: true,
    sortOrder: 3,
    priceMinor: { INR: 2500, USD: 100, GBP: 100, EUR: 100, AED: 100, AUD: 100, CAD: 100 },
  },
];

const ensurePricingDefaults = async () => {
  try {
    if (!CURRENCIES.some((currency) => currency.code === config.pricing.defaultCurrencyCode)) {
      throw new Error(`Unsupported DEFAULT_CURRENCY_CODE: ${config.pricing.defaultCurrencyCode}`);
    }
    for (const currency of CURRENCIES) {
      await Currency.updateOne(
        { code: currency.code },
        { $setOnInsert: { ...currency, isBase: currency.code === config.pricing.defaultCurrencyCode, status: "active" } },
        { upsert: true }
      );
    }
    await PricingSettings.updateOne(
      { key: "pricing" },
      { $setOnInsert: { defaultCurrencyCode: config.pricing.defaultCurrencyCode } },
      { upsert: true }
    );

    const settings = await PricingSettings.findOne({ key: "pricing" }).lean();
    const defaultCode = settings?.defaultCurrencyCode || config.pricing.defaultCurrencyCode;
    await Currency.updateMany({}, { $set: { isBase: false } });
    await Currency.updateOne({ code: defaultCode }, { $set: { isBase: true } });

    for (const entry of DEFAULT_PRODUCTS) {
      const { priceMinor, ...product } = entry;
      await Product.updateOne({ key: product.key }, { $setOnInsert: product }, { upsert: true });
      for (const currency of CURRENCIES) {
        await Price.updateOne(
          { productKey: product.key, currency: currency.code },
          { $setOnInsert: { amount: priceMinor[currency.code], status: "active" } },
          { upsert: true }
        );
      }
    }

    logger.info("Pricing defaults ensured.");
  } catch (err) {
    logger.error("ensurePricingDefaults failed:", err.message);
  }
};

module.exports = { ensurePricingDefaults };
