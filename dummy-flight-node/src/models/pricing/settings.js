const mongoose = require("mongoose");

const pricingSettingsSchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true, default: "pricing" },
  defaultCurrencyCode: { type: String, required: true, uppercase: true, default: "INR" },
}, { timestamps: true });

module.exports = mongoose.model("PricingSettings", pricingSettingsSchema);
