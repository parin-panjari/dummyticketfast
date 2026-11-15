const Product = require("../../models/pricing/product");
const Price = require("../../models/pricing/price");
const { resolvePublicCurrency } = require("../../helper/pricing");
const logger = require("../../config/logger");
const { success, error } = require("../../helper/ApiResponse");

const getPublicPricing = async (req, res) => {
  try {
    const { currency, currencies, countryCode } = await resolvePublicCurrency(req, req.query.currency);
    if (!currency) return success(res, { currency: null, currencies: [], products: [], countryCode }, "OK");

    const [products, prices] = await Promise.all([
      Product.find({ status: "active" }).sort({ sortOrder: 1, name: 1 }),
      Price.find({ currency: currency.code, status: "active" }),
    ]);

    const amountByProduct = new Map(prices.map((p) => [p.productKey, p.amount]));
    const items = products
      .map((p) => ({
        key: p.key,
        name: p.name,
        perPassenger: p.perPassenger,
        amount: amountByProduct.has(p.key) ? amountByProduct.get(p.key) : null,
      }))
      .filter((p) => p.amount != null);

    return success(
      res,
      {
        currency: { code: currency.code, name: currency.name, symbol: currency.symbol, decimals: currency.decimals },
        currencies: currencies.map(({ code, name, symbol, decimals }) => ({ code, name, symbol, decimals })),
        countryCode,
        products: items,
      },
      "OK"
    );
  } catch (err) {
    logger.error("getPublicPricing error:", err);
    return error(res, "Could not load pricing", 500);
  }
};

module.exports = { getPublicPricing };
