const Currency = require("../models/pricing/currency");
const Product = require("../models/pricing/product");
const Price = require("../models/pricing/price");
const PricingSettings = require("../models/pricing/settings");
const config = require("../config");

const MARKET_CURRENCIES = {
  IN: "INR", US: "USD", GB: "GBP", AE: "AED", AU: "AUD", CA: "CAD",
};
const EUROPEAN_COUNTRIES = new Set((
  "AD AL AT AX BA BE BG BY CH CY CZ DE DK EE ES FI FO FR GG GI GR HR HU " +
  "IE IM IS IT JE LI LT LU LV MC MD ME MK MT NL NO PL PT RO RS RU SE SI " +
  "SJ SK SM UA VA"
).split(/\s+/));

const currencyForCountry = (countryCode) => {
  const code = String(countryCode || "").trim().toUpperCase();
  if (MARKET_CURRENCIES[code]) return MARKET_CURRENCIES[code];
  return EUROPEAN_COUNTRIES.has(code) ? "EUR" : null;
};

const calculateTotalMinor = (unitAmountMinor, passengerCount, perPassenger = true) => {
  if (!Number.isSafeInteger(unitAmountMinor) || unitAmountMinor <= 0) {
    throw new Error("Invalid configured booking price");
  }
  const count = Math.max(1, Number(passengerCount) || 1);
  if (!Number.isSafeInteger(count)) throw new Error("Invalid passenger count");
  const totalMinor = perPassenger ? unitAmountMinor * count : unitAmountMinor;
  if (!Number.isSafeInteger(totalMinor) || totalMinor <= 0) {
    throw new Error("Invalid configured booking price");
  }
  return totalMinor;
};

// Read geolocation only from headers supplied by a trusted edge/proxy.
// This keeps visitor IPs on the merchant infrastructure instead of sending
// them to a third-party geolocation service.
const countryFromRequest = (req) => {
  const value = req?.headers?.["cf-ipcountry"] || req?.headers?.["x-vercel-ip-country"];
  const code = String(value || "").trim().toUpperCase();
  return /^[A-Z]{2}$/.test(code) && code !== "XX" ? code : null;
};

const getDefaultCurrencyCode = async () => {
  const settings = await PricingSettings.findOne({ key: "pricing" }).lean();
  if (settings?.defaultCurrencyCode) return settings.defaultCurrencyCode;
  const legacy = await Currency.findOne({ isBase: true, status: "active" }).sort({ code: 1 }).lean();
  return legacy?.code || config.pricing.defaultCurrencyCode || "INR";
};

const resolvePublicCurrency = async (req, requestedCode) => {
  const active = await Currency.find({ status: "active" }).sort({ code: 1 }).lean();
  const byCode = new Map(active.map((c) => [c.code, c]));
  const requested = String(requestedCode || "").trim().toUpperCase();
  if (requested && byCode.has(requested)) return { currency: byCode.get(requested), currencies: active, countryCode: null };

  const countryCode = countryFromRequest(req);
  const regionalCode = currencyForCountry(countryCode);
  const defaultCode = await getDefaultCurrencyCode();
  const currency = byCode.get(regionalCode) || byCode.get(defaultCode) || byCode.get("INR") || active[0] || null;
  return { currency, currencies: active, countryCode };
};

const getProductPrice = async (productKey, currencyCode, passengerCount) => {
  const [currency, product, price] = await Promise.all([
    Currency.findOne({ code: String(currencyCode).toUpperCase(), status: "active" }).lean(),
    Product.findOne({ key: productKey, status: "active" }).lean(),
    Price.findOne({ productKey, currency: String(currencyCode).toUpperCase(), status: "active" }).lean(),
  ]);
  if (!currency) throw new Error("Selected currency is unavailable");
  if (!product || !price) throw new Error(`Pricing is not configured for ${productKey} in ${currency.code}`);
  const count = Math.max(1, Number(passengerCount) || 1);
  const totalMinor = calculateTotalMinor(price.amount, count, product.perPassenger);
  return {
    totalPrice: totalMinor / (10 ** currency.decimals),
    totalPriceMinor: totalMinor,
    perPassengerAmountMinor: price.amount,
    passengerCount: count,
    currency: currency.code,
    currencyDecimals: currency.decimals,
    productKey,
    perPassenger: product.perPassenger,
  };
};

module.exports = {
  MARKET_CURRENCIES,
  EUROPEAN_COUNTRIES,
  currencyForCountry,
  calculateTotalMinor,
  countryFromRequest,
  getDefaultCurrencyCode,
  resolvePublicCurrency,
  getProductPrice,
};
