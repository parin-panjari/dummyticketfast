import config from "@config";

let stripePromise = null;

/**
 * Dynamically loads Stripe.js v3 from https://js.stripe.com/v3/
 * and initializes it with the publishable key.
 */
export const loadStripeInstance = () => {
  if (stripePromise) return stripePromise;

  stripePromise = new Promise((resolve, reject) => {
    if (typeof window === "undefined") {
      resolve(null);
      return;
    }

    if (window.Stripe) {
      resolve(window.Stripe(config.stripePublishableKey));
      return;
    }

    const script = document.createElement("script");
    script.src = "https://js.stripe.com/v3/";
    script.async = true;
    script.onload = () => {
      if (window.Stripe) {
        resolve(window.Stripe(config.stripePublishableKey));
      } else {
        reject(new Error("Stripe.js failed to initialize"));
      }
    };
    script.onerror = () => {
      reject(new Error("Failed to load Stripe.js from stripe.com"));
    };

    document.head.appendChild(script);
  });

  return stripePromise;
};
