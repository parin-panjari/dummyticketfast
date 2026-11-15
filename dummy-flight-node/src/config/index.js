require("dotenv").config();

const config = {
  env: process.env.NODE_ENV || "development",
  port: Number(process.env.PORT) || 5000,
  apiPrefix: process.env.API_PREFIX || "/api",
  GOOGLE_FLIGHT_API_URL: process.env.GOOGLE_FLIGHT_API_URL,
  GOOGLE_FLIGHT_API_HOST: process.env.GOOGLE_FLIGHT_API_HOST,
  GOOGLE_FLIGHT_API_KEY: process.env.GOOGLE_FLIGHT_API_KEY,
  flightSearchVendor: String(process.env.FLIGHT_SEARCH_VENDOR || "").trim().toLowerCase(),

  booking: {
    url: process.env.BOOKING_FLIGHT_API_URL,
    host: process.env.BOOKING_FLIGHT_API_HOST,
    key: process.env.BOOKING_FLIGHT_API_KEY,
  },
  TOKEN_EXPIRES_IN: process.env.TOKEN_EXPIRES_IN || "30m",
  jwtSecret: process.env.JWT_SECRET || "dev-insecure-secret-change-me",

  STRIPE_SECRET_KEY: process.env.STRIPE_SECRET_KEY || "",
  pricing: {
    defaultCurrencyCode: String(process.env.DEFAULT_CURRENCY_CODE || "INR").toUpperCase(),
  },
  fx: {
    marginPercent: Number(process.env.FX_CONVERSION_MARGIN_PERCENT) || 0,
    quoteTtlMinutes: Math.max(1, Number(process.env.FX_QUOTE_TTL_MINUTES) || 15),
  },
  razorpay: {
    keyId: process.env.RAZORPAY_KEY_ID || "",
    keySecret: process.env.RAZORPAY_KEY_SECRET || "",
    webhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET || "",
    supportedCurrencies: String(process.env.RAZORPAY_SUPPORTED_CURRENCIES || "INR")
      .split(",").map((code) => code.trim().toUpperCase()).filter(Boolean),
  },

  db: {
    url: process.env.MONGODB_URL || process.env.MONGODB_URI || "",
    enabled: String(process.env.MONGODB_ENABLED || "false").toLowerCase() === "true",
  },

  // Email one-time passcode used as a second factor on admin login.
  otp: {
    length: Number(process.env.OTP_LENGTH) || 6,
    expMinutes: Number(process.env.OTP_EXP_MINUTES) || 5,
    maxAttempts: Number(process.env.OTP_MAX_ATTEMPTS) || 5,
    resendCooldownSec: Number(process.env.OTP_RESEND_COOLDOWN_SEC) || 30,
  },

  // SMTP for outbound email. When host/user/pass are empty (typical in dev),
  // email is skipped and the OTP is logged to the server console instead.
  smtp: {
    host: process.env.SMTP_HOST || "",
    port: Number(process.env.SMTP_PORT) || 587,
    secure: String(process.env.SMTP_SECURE || "false").toLowerCase() === "true",
    user: process.env.SMTP_USER || "",
    pass: process.env.SMTP_PASS || "",
    from: process.env.EMAIL_FROM || "DummyFlight <no-reply@dummyflight.com>",
    configured: !!(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS),
  },
};

module.exports = config;
