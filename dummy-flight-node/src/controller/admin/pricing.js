const Currency = require("../../models/pricing/currency");
const Product = require("../../models/pricing/product");
const Price = require("../../models/pricing/price");
const PricingSettings = require("../../models/pricing/settings");
const logger = require("../../config/logger");
const { success, error } = require("../../helper/ApiResponse");
const { toMinor } = require("../../helper/money");

const CODE_RE = /^[A-Za-z]{3}$/;

const serializeCurrency = (c) => ({
  code: c.code,
  name: c.name,
  symbol: c.symbol,
  decimals: c.decimals,
  isBase: c.isBase,
  status: c.status,
});

const serializeProduct = (p) => ({
  key: p.key,
  name: p.name,
  description: p.description,
  perPassenger: p.perPassenger,
  status: p.status,
  sortOrder: p.sortOrder,
});

// `amount` is in minor units; the client formats it using the currency decimals.
const serializePrice = (p) => ({
  productKey: p.productKey,
  currency: p.currency,
  amount: p.amount,
  status: p.status,
});

/**
 * Everything the pricing screen needs in one call: the currencies, the product
 * catalogue, and the price book.
 * GET /api/admin/pricing
 */
const getPricing = async (_req, res) => {
  try {
    const [currencies, products, prices, settings] = await Promise.all([
      Currency.find().sort({ isBase: -1, code: 1 }),
      Product.find().sort({ sortOrder: 1, name: 1 }),
      Price.find(),
      PricingSettings.findOne({ key: "pricing" }).lean(),
    ]);
    const defaultCurrencyCode = settings?.defaultCurrencyCode || currencies.find((c) => c.isBase)?.code || "INR";
    return success(
      res,
      {
        currencies: currencies.map((currency) => ({ ...serializeCurrency(currency), isBase: currency.code === defaultCurrencyCode })),
        defaultCurrencyCode,
        products: products.map(serializeProduct),
        prices: prices.map(serializePrice),
      },
      "OK"
    );
  } catch (err) {
    logger.error("getPricing error:", err);
    return error(res, "Could not load pricing", 500);
  }
};

/** Set the default shown for unsupported markets and the legacy base marker. */
const setDefaultCurrency = async (req, res) => {
  try {
    const code = String(req.body.currency || "").trim().toUpperCase();
    const currency = await Currency.findOne({ code, status: "active" });
    if (!currency) return error(res, "Choose an active currency", 400);
    await PricingSettings.updateOne(
      { key: "pricing" },
      { $set: { defaultCurrencyCode: code } },
      { upsert: true }
    );
    await Currency.updateMany({}, { $set: { isBase: false } });
    await Currency.updateOne({ code }, { $set: { isBase: true } });
    return success(res, { defaultCurrencyCode: code }, "Default currency updated");
  } catch (err) {
    logger.error("setDefaultCurrency error:", err);
    return error(res, "Could not update the default currency", 500);
  }
};

/**
 * Add a currency.
 * POST /api/admin/currencies  { code, name, symbol, decimals }
 */
const createCurrency = async (req, res) => {
  try {
    const code = String(req.body.code || "").trim().toUpperCase();
    const name = String(req.body.name || "").trim();
    const symbol = String(req.body.symbol || "").trim();
    const rawDecimals = req.body.decimals;
    const decimals =
      rawDecimals === undefined || rawDecimals === null || rawDecimals === ""
        ? 2
        : Number(rawDecimals);

    if (!CODE_RE.test(code)) {
      return error(res, "Currency code must be 3 letters (ISO 4217), e.g. EUR", 400);
    }
    if (!name) return error(res, "Currency name is required", 400);
    if (!symbol) return error(res, "Currency symbol is required", 400);
    if (!Number.isInteger(decimals) || decimals < 0 || decimals > 4) {
      return error(res, "Decimal places must be a whole number between 0 and 4", 400);
    }

    const exists = await Currency.findOne({ code });
    if (exists) return error(res, `${code} is already set up`, 409);

    const currency = await Currency.create({
      code,
      name,
      symbol,
      decimals,
      isBase: false,
      status: "active",
    });
    return success(res, { currency: serializeCurrency(currency) }, `${code} added`, 201);
  } catch (err) {
    logger.error("createCurrency error:", err);
    return error(res, "Could not add the currency", 500);
  }
};

/**
 * Update a currency's display details or status. The base currency cannot be
 * disabled and no currency's code can change.
 * PATCH /api/admin/currencies/:code  { name, symbol, decimals, status }
 */
const updateCurrency = async (req, res) => {
  try {
    const code = String(req.params.code || "").trim().toUpperCase();
    const currency = await Currency.findOne({ code });
    if (!currency) return error(res, "Currency not found", 404);

    if (req.body.name !== undefined) {
      currency.name = String(req.body.name).trim() || currency.name;
    }
    if (req.body.symbol !== undefined) {
      currency.symbol = String(req.body.symbol).trim() || currency.symbol;
    }
    if (req.body.decimals !== undefined) {
      const d = Number(req.body.decimals);
      if (!Number.isInteger(d) || d < 0 || d > 4) {
        return error(res, "Decimal places must be a whole number between 0 and 4", 400);
      }
      currency.decimals = d;
    }
    if (req.body.status !== undefined) {
      const s = String(req.body.status);
      if (!["active", "disabled"].includes(s)) return error(res, "Invalid status", 400);
      if (currency.isBase && s === "disabled") {
        return error(res, "The base currency can't be disabled", 400);
      }
      currency.status = s;
    }

    await currency.save();
    return success(res, { currency: serializeCurrency(currency) }, `${code} updated`);
  } catch (err) {
    logger.error("updateCurrency error:", err);
    return error(res, "Could not update the currency", 500);
  }
};

/**
 * Remove a currency and its prices. The base currency cannot be removed.
 * DELETE /api/admin/currencies/:code
 */
const deleteCurrency = async (req, res) => {
  try {
    const code = String(req.params.code || "").trim().toUpperCase();
    const currency = await Currency.findOne({ code });
    if (!currency) return error(res, "Currency not found", 404);
    const settings = await PricingSettings.findOne({ key: "pricing" }).lean();
    if (currency.isBase || settings?.defaultCurrencyCode === code) return error(res, "The default currency can't be removed", 400);

    await Price.deleteMany({ currency: code });
    await currency.deleteOne();
    return success(res, { code }, `${code} removed`);
  } catch (err) {
    logger.error("deleteCurrency error:", err);
    return error(res, "Could not remove the currency", 500);
  }
};

/**
 * Set (or update) the per-passenger price of a product in a currency. `amount`
 * is received in major units (e.g. 15.00) and stored in minor units.
 * PUT /api/admin/prices  { productKey, currency, amount }
 */
const upsertPrice = async (req, res) => {
  try {
    const productKey = String(req.body.productKey || "").trim().toLowerCase();
    const currencyCode = String(req.body.currency || "").trim().toUpperCase();

    const product = await Product.findOne({ key: productKey });
    if (!product) return error(res, "Unknown product", 404);
    const currency = await Currency.findOne({ code: currencyCode });
    if (!currency) return error(res, "Unknown currency", 404);

    const major = Number(req.body.amount);
    if (!Number.isFinite(major) || major < 0) {
      return error(res, "Enter a valid price", 400);
    }

    const amount = toMinor(major, currency.decimals);
    const price = await Price.findOneAndUpdate(
      { productKey, currency: currencyCode },
      { $set: { amount, status: "active" } },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );
    return success(res, { price: serializePrice(price) }, "Price saved");
  } catch (err) {
    logger.error("upsertPrice error:", err);
    return error(res, "Could not save the price", 500);
  }
};

/**
 * Clear a product's price in a currency (leaves it unpriced).
 * DELETE /api/admin/prices?productKey=&currency=
 */
const deletePrice = async (req, res) => {
  try {
    const productKey = String(req.query.productKey || req.body.productKey || "")
      .trim()
      .toLowerCase();
    const currencyCode = String(req.query.currency || req.body.currency || "")
      .trim()
      .toUpperCase();
    await Price.deleteOne({ productKey, currency: currencyCode });
    return success(res, { productKey, currency: currencyCode }, "Price cleared");
  } catch (err) {
    logger.error("deletePrice error:", err);
    return error(res, "Could not clear the price", 500);
  }
};

module.exports = {
  getPricing,
  setDefaultCurrency,
  createCurrency,
  updateCurrency,
  deleteCurrency,
  upsertPrice,
  deletePrice,
};
