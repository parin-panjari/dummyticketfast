const mongoose = require("mongoose");

const razorpayWebhookEventSchema = new mongoose.Schema({
  eventId: { type: String, required: true, unique: true },
  type: { type: String, required: true },
  payload: { type: mongoose.Schema.Types.Mixed, required: true },
  status: { type: String, enum: ["received", "processed", "failed"], default: "received" },
  error: { type: String, default: "" },
  receivedAt: { type: Date, default: Date.now },
  processedAt: { type: Date, default: null },
});

module.exports = mongoose.model("RazorpayWebhookEvent", razorpayWebhookEventSchema);
