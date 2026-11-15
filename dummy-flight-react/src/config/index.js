// Central place for client config. Values come from webpack Dotenv at build time.
const config = {
  apiBaseUrl: process.env.API_BASE_URL || "http://localhost:5000/api",
  stripePublishableKey: process.env.STRIPE_PUBLISHABLE_KEY || "",
  paymentProvider: (process.env.PAYMENT_PROVIDER || "stripe").toLowerCase(),
};

export default config;
