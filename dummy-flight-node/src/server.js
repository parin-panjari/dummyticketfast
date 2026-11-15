const app = require("./app");
const config = require("./config");
const logger = require("./config/logger");
const { connectDB } = require("./config/db");
const { ensurePricingDefaults } = require("./bootstrap/ensurePricingDefaults");
const { ensureVendors } = require("./bootstrap/ensureVendors");

const start = async () => {
  try {
    const conn = await connectDB();
    // Seed the base currency + product catalogue once the DB is available.
    if (conn) {
      await ensurePricingDefaults();
      await ensureVendors();
    }
    const host = process.env.HOST || "0.0.0.0";
    app.listen(config.port, host, () => logger.info(`Dummy Flight API listening on ${host}:${config.port} (${config.env})`));
  } catch (err) {
    logger.error("Failed to start server:", err.message);
    process.exit(1);
  }
};

process.on("unhandledRejection", (err) => logger.error("unhandledRejection:", err));
process.on("uncaughtException", (err) => { logger.error("uncaughtException:", err); process.exit(1); });

start();
