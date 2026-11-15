import React, { useState, useEffect } from "react";
import { loadStripeInstance } from "@utils/stripe";
import { getPaymentSecret } from "@services/flights";
import OnlineStripePopup from "./OnlineStripePopup";

/**
 * StripeWrapper
 *
 * Direct counterpart of Dahrtours `StripeWrapper.js`.
 * Responsible for fetching the payment secret with server-side review price verification,
 * initializing Stripe, and mounting the `OnlineStripePopup`.
 */
const StripeWrapper = ({
  show,
  setShow,
  reviewId,
  totalPrice,
  currency = "USD",
  passengers = [],
  contact = {},
  onPaymentSuccess,
  onClose,
}) => {
  const [clientSecret, setClientSecret] = useState("");
  const [stripe, setStripe] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!show) {
      setClientSecret("");
      setError("");
      setLoading(false);
      return;
    }

    if (!totalPrice && !reviewId) {
      return;
    }

    let active = true;

    const initializePayment = async () => {
      setLoading(true);
      setError("");

      try {
        // 1. Fetch payment secret from backend (exact Dahrtours pattern)
        const response = await getPaymentSecret({
          reviewId,
          totalPrice,
          currency,
        });

        if (!active) return;

        const secret = response?.data?.clientSecret;
        if (!secret) {
          throw new Error("Could not initialize Stripe payment session.");
        }
        setClientSecret(secret);

        // 2. Load Stripe.js instance
        const stripeInstance = await loadStripeInstance();
        if (!active) return;
        if (!stripeInstance) {
          throw new Error("Stripe SDK failed to load. Please check your network.");
        }
        setStripe(stripeInstance);
      } catch (err) {
        console.error("Error initializing Stripe payment:", err);
        if (active) {
          setError(err?.message || "Failed to initialize payment gateway.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    initializePayment();

    return () => {
      active = false;
    };
  }, [show, reviewId, totalPrice, currency]);

  const handleClose = () => {
    setShow(false);
    if (onClose) onClose();
  };

  return (
    <>
      {/* Loading overlay while obtaining payment secret from backend */}
      {show && loading && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm" />
          <div className="relative rounded-2xl bg-white p-8 text-center shadow-2xl max-w-sm w-full">
            <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-brand-600 border-t-transparent" />
            <h4 className="mt-4 text-base font-bold text-ink">Securing checkout session…</h4>
            <p className="mt-1 text-xs text-ink-muted">Connecting with Stripe payment gateway</p>
          </div>
        </div>
      )}

      {/* Error state if server secret creation failed */}
      {show && !loading && error && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={handleClose} />
          <div className="relative rounded-2xl bg-white p-6 text-center shadow-2xl max-w-sm w-full">
            <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-red-100 text-red-600">
              <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
            </div>
            <h4 className="mt-3 text-base font-bold text-ink">Payment Initialization Error</h4>
            <p className="mt-1 text-xs text-ink-muted">{error}</p>
            <button
              type="button"
              onClick={handleClose}
              className="btn-primary mt-4 w-full py-2.5 text-sm font-semibold"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Popup Dialog once clientSecret and stripe instance are ready */}
      {show && clientSecret && stripe && (
        <OnlineStripePopup
          show={show}
          setShow={setShow}
          stripe={stripe}
          clientSecret={clientSecret}
          totalAmount={totalPrice}
          currency={currency}
          passengers={passengers}
          contact={contact}
          onPaymentSuccess={onPaymentSuccess}
          onClose={onClose}
        />
      )}
    </>
  );
};

export default StripeWrapper;
