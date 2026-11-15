const mongoose = require("mongoose");
const config = require("./index");
const logger = require("./logger");

const connectDB = async () => {
  if (!config.db.enabled) {
    logger.info("MongoDB disabled (MONGODB_ENABLED=false) — skipping connection.");
    return null;
  }
  if (!config.db.url) {
    logger.warn("MONGODB_URL is empty — skipping connection.");
    return null;
  }
  mongoose.set("strictQuery", true);
  await mongoose.connect(config.db.url);
  logger.info("MongoDB connected.");
  return mongoose.connection;
};

module.exports = { connectDB };