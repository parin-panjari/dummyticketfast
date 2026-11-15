const mongoose = require("mongoose");

const paymentAttemptSchema = new mongoose.Schema({
  reviewId: { type: mongoose.Schema.Types.ObjectId, ref: "FlightBookings", required: true },
  provider: { type: String, enum: ["razorpay"], required: true },
  receipt: { type: String, required: true, unique: true },
  razorpayOrderId: { type: String, unique: true, sparse: true },
  razorpayPaymentId: { type: String, unique: true, sparse: true },
  amount: { type: Number, required: true }, // integer in provider currency subunits
  currency: { type: String, required: true, uppercase: true },
  currencyDecimals: { type: Number, default: 2, min: 0, max: 4 },
  pricingCurrency: { type: String, default: "", uppercase: true },
  pricingAmountMinor: { type: Number, default: 0, min: 0 },
  perPassengerAmountMinor: { type: Number, default: 0, min: 0 },
  passengerCount: { type: Number, default: 1, min: 1 },
  quoteId: { type: mongoose.Schema.Types.ObjectId, ref: "PaymentQuote", default: null },
  exchangeRate: { type: Number, default: null, min: 0 },
  exchangeRateDate: { type: String, default: "" },
  exchangeRateSource: { type: String, default: "" },
  exchangeRateMarginPercent: { type: Number, default: 0 },
  status: {
    type: String,
    enum: ["creating", "created", "authorized", "captured", "failed"],
    default: "creating",
  },
  active: { type: Boolean, default: true },
}, { timestamps: true });

// One open attempt per booking prevents repeated clicks from creating multiple orders.
paymentAttemptSchema.index({ reviewId: 1 }, { unique: true, partialFilterExpression: { active: true } });

module.exports = mongoose.model("PaymentAttempt", paymentAttemptSchema);
