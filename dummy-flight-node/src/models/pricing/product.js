const mongoose = require("mongoose");

/**
 * A sellable reservation type (one-way, round-trip, hotel). Products are a
 * fixed catalogue managed by the system; admins set a price per currency for
 * each one (see the Price model). `perPassenger` means the price is charged
 * for every passenger on the booking.
 */
const productSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    name: { type: String, required: true, trim: true },
    description: { type: String, default: "", trim: true },
    perPassenger: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 0 },
    status: { type: String, enum: ["active", "disabled"], default: "active" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Product", productSchema);
