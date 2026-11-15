const Vendor = require("../models/vendor/vendor");
const logger = require("../config/logger");

const DEFAULT_VENDORS = [
  {
    key: "google",
    name: "Google Flights",
    description: "Live fares collected from Google Flights.",
    active: true,
  },
  {
    key: "bookingcom",
    name: "Booking.com",
    description: "Flight offers from the Booking.com flights API.",
    active: false,
  },
];

const ensureVendors = async () => {
  try {
    for (const v of DEFAULT_VENDORS) {
      await Vendor.updateOne({ key: v.key }, { $setOnInsert: v }, { upsert: true });
    }
    const active = await Vendor.findOne({ active: true });
    if (!active) {
      await Vendor.updateOne({ key: "google" }, { $set: { active: true } });
    }
    logger.info("Vendors ensured.");
  } catch (err) {
    logger.error("ensureVendors failed:", err.message);
  }
};

module.exports = { ensureVendors };
