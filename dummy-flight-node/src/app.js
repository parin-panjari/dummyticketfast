const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const rateLimit = require("express-rate-limit");

const config = require("./config");
const logger = require("./config/logger");
const routes = require("./routes");
const { error } = require("./helper/ApiResponse");

if (config.env === "production" && (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32)) {
  throw new Error("Production startup requires a strong JWT_SECRET of at least 32 characters.");
}

const app = express();

app.use(helmet());
// Hostinger's proxy/CDN forwards the original client address and HTTPS protocol.
app.set("trust proxy", 1);
const allowedOrigins = String(process.env.CORS_ORIGINS || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.length === 0 || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error("Origin is not allowed by CORS"));
  },
}));
app.use(express.json({ limit: "1mb", verify: (req, _res, buf) => { req.rawBody = buf; } }));
app.use(express.urlencoded({ extended: true }));
if (config.env !== "test") app.use(morgan("dev"));
app.use(rateLimit({ windowMs: 60 * 1000, max: 120, standardHeaders: true, legacyHeaders: false }));

app.get("/health", (_req, res) => res.json({ success: true, service: "dummy-flight", env: config.env }));

app.use(config.apiPrefix, routes);

app.use((req, res) => {
  return error(res, `Route ${req.originalUrl} not found`, 404);
});

app.use((err, req, res, _next) => {
  logger.error("Unhandled error:", err);
  return error(res, err.message || "Internal Server Error", err.status || 500);
});

module.exports = app;
