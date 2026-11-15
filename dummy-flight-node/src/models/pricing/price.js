const mongoose = require("mongoose");

/**
 * The price book. One row is the per-passenger price of a product in a single
 * currency. `amount` is stored in MINOR units (e.g. cents) as an integer, so
 * all money maths stays exact — never store money as a float.
 * A product has at most one price per currency (unique compound index).
 */
const priceSchema = new mongoose.Schema(
  {
    productKey: { type: String, required: true, lowercase: true, trim: true, index: true },
    currency: { type: String, required: true, uppercase: true, trim: true, index: true },
    amount: { type: Number, required: true, min: 0 }, // minor units, integer
    status: { type: String, enum: ["active", "disabled"], default: "active" },
  },
  { timestamps: true }
);

priceSchema.index({ productKey: 1, currency: 1 }, { unique: true });

module.exports = mongoose.model("Price", priceSchema);
