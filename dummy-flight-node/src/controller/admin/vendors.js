const Vendor = require("../../models/vendor/vendor");
const { success, error } = require("../../helper/ApiResponse");
const logger = require("../../config/logger");
const config = require("../../config");

const serialize = (v) => ({
  key: v.key,
  name: v.name,
  description: v.description,
  active: v.active,
});

const listVendors = async (_req, res) => {
  try {
    const vendors = await Vendor.find().sort({ name: 1 });
    return success(res, { vendors: vendors.map(serialize) }, "OK");
  } catch (err) {
    logger.error("listVendors error:", err);
    return error(res, "Could not load vendors", 500);
  }
};

const activateVendor = async (req, res) => {
  try {
    const key = String(req.params.key || "").trim().toLowerCase();
    const vendor = await Vendor.findOne({ key });
    if (!vendor) return error(res, "Vendor not found", 404);

    await Vendor.updateMany({}, { $set: { active: false } });
    vendor.active = true;
    await vendor.save();

    const vendors = await Vendor.find().sort({ name: 1 });
    return success(res, { vendors: vendors.map(serialize) }, `${vendor.name} is now active`);
  } catch (err) {
    logger.error("activateVendor error:", err);
    return error(res, "Could not activate vendor", 500);
  }
};

const getActiveVendor = async () => {
  // Allow local/deployment configuration to select the provider without depending
  // on a possibly stale vendor setting in MongoDB.
  if (["google", "bookingcom"].includes(config.flightSearchVendor)) {
    return config.flightSearchVendor;
  }
  try {
    const vendor = await Vendor.findOne({ active: true });
    return vendor?.key || "google";
  } catch (err) {
    return "google";
  }
};

module.exports = { listVendors, activateVendor, getActiveVendor };
