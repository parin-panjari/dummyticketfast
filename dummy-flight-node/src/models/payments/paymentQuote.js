const mongoose = require("mongoose");

const paymentQuoteSchema = new mongoose.Schema({
  reviewId: { type: mongoose.Schema.Types.ObjectId, ref: "FlightBookings", required: true, index: true },
  sourceCurrency: { type: String, required: true, uppercase: true },
  sourceAmountMinor: { type: Number, required: true, min: 1 },
  paymentCurrency: { type: String, required: true, uppercase: true, default: "INR" },
  paymentAmountMinor: { type: Number, required: true, min: 1 },
  rate: { type: Number, required: true, min: 0 },
  rateDate: { type: String, required: true },
  rateSource: { type: String, required: true, default: "Frankfurter" },
  marginPercent: { type: Number, default: 0 },
  expiresAt: { type: Date, required: true, index: true },
  status: { type: String, enum: ["pending", "used", "expired"], default: "pending" },
}, { timestamps: true });

module.exports = mongoose.model("PaymentQuote", paymentQuoteSchema);
