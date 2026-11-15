// Minimal structured logger. Swap for pino/winston later without touching callers.
const ts = () => new Date().toISOString();
const log = (level, args) => console[level === "error" ? "error" : level === "warn" ? "warn" : "log"](
  `[${ts()}] [${level.toUpperCase()}]`, ...args
);

module.exports = {
  info: (...a) => log("info", a),
  warn: (...a) => log("warn", a),
  error: (...a) => log("error", a),
  debug: (...a) => (process.env.NODE_ENV !== "production" ? log("debug", a) : undefined),
};
