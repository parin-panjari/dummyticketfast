const mongoose = require("mongoose");

/**
 * A currency the portal can sell in. The base currency (USD) is the reference
 * every other price is quoted against; exactly one currency is the base.
 * `decimals` drives how amounts are stored and displayed (2 for USD/EUR,
 * 0 for zero-decimal currencies such as JPY).
 */
const currencySchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      minlength: 3,
      maxlength: 3,
      index: true,
    },
    name: { type: String, required: true, trim: true },
    symbol: { type: String, required: true, trim: true },
    decimals: { type: Number, default: 2, min: 0, max: 4 },
    isBase: { type: Boolean, default: false },
    status: { type: String, enum: ["active", "disabled"], default: "active" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Currency", currencySchema);
