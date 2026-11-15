import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { formatCurrencyAmount } from "@context/CurrencyContext";

/**
 * OnlineStripePopup
 *
 * Implements the exact 3-field card layout (Card Number, Expiration Date, Security Code / CVC)
 * matching Dahrtours OnlineStripePopup architecture, using official Stripe Elements v3.
 */
export default function OnlineStripePopup({
  show,
  setShow,
  stripe,
  clientSecret,
  totalAmount = 0,
  currency = "USD",
  passengers = [],
  contact = {},
  onPaymentSuccess,
  onClose,
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({
    cardNumber: null,
    cardExpiry: null,
    cardCvc: null,
  });
  const [isFieldComplete, setIsFieldComplete] = useState({
    cardNumber: false,
    cardExpiry: false,
    cardCvc: false,
  });

  const defaultBillingName =
    passengers[0]?.firstName && passengers[0]?.lastName
      ? `${passengers[0].firstName} ${passengers[0].lastName}`
      : "";
  const [billingName, setBillingName] = useState(defaultBillingName);

  const cardNumberRef = useRef(null);
  const cardExpiryRef = useRef(null);
  const cardCvcRef = useRef(null);

  const elementsRef = useRef(null);
  const cardNumberElementRef = useRef(null);

  // Mount separate Stripe Elements (Card Number, Expiry, CVC)
  useEffect(() => {
    if (!show || !stripe || !clientSecret) return;

    let destroyed = false;

    try {
      const elements = stripe.elements();
      elementsRef.current = elements;

      const elementStyles = {
        base: {
          fontSize: "15px",
          color: "#0f172a",
          fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
          "::placeholder": {
            color: "#94a3b8",
          },
          iconColor: "#2563eb",
        },
        invalid: {
          color: "#dc2626",
          iconColor: "#dc2626",
        },
      };

      // 1. Card Number Element with brand icons
      const cardNumber = elements.create("cardNumber", {
        showIcon: true,
        style: elementStyles,
      });
      cardNumberElementRef.current = cardNumber;

      // 2. Card Expiry Element
      const cardExpiry = elements.create("cardExpiry", {
        style: elementStyles,
      });

      // 3. Card CVC Element
      const cardCvc = elements.create("cardCvc", {
        style: elementStyles,
      });

      if (cardNumberRef.current) {
        cardNumberRef.current.innerHTML = "";
        cardNumber.mount(cardNumberRef.current);
        cardNumber.on("change", (e) => {
          setFieldErrors((prev) => ({ ...prev, cardNumber: e.error ? e.error.message : null }));
          setIsFieldComplete((prev) => ({ ...prev, cardNumber: e.complete }));
        });
      }

      if (cardExpiryRef.current) {
        cardExpiryRef.current.innerHTML = "";
        cardExpiry.mount(cardExpiryRef.current);
        cardExpiry.on("change", (e) => {
          setFieldErrors((prev) => ({ ...prev, cardExpiry: e.error ? e.error.message : null }));
          setIsFieldComplete((prev) => ({ ...prev, cardExpiry: e.complete }));
        });
      }

      if (cardCvcRef.current) {
        cardCvcRef.current.innerHTML = "";
        cardCvc.mount(cardCvcRef.current);
        cardCvc.on("change", (e) => {
          setFieldErrors((prev) => ({ ...prev, cardCvc: e.error ? e.error.message : null }));
          setIsFieldComplete((prev) => ({ ...prev, cardCvc: e.complete }));
        });
      }
    } catch (err) {
      console.error("Error mounting Stripe Elements:", err);
      setError("Failed to mount payment form. Please try again.");
    }

    return () => {
      destroyed = true;
      try {
        if (cardNumberElementRef.current) cardNumberElementRef.current.destroy();
      } catch {
        /* ignore */
      }
    };
  }, [show, stripe, clientSecret]);

  // Synchronize billing name when passengers prop updates
  useEffect(() => {
    if (defaultBillingName && !billingName) {
      setBillingName(defaultBillingName);
    }
  }, [defaultBillingName, billingName]);

  const formattedAmount = formatCurrencyAmount(totalAmount, { code: currency || "USD", decimals: 2 });

  const handlePayNow = async (e) => {
    e.preventDefault();
    setError("");

    if (!stripe) {
      setError("Stripe payment gateway has not loaded yet.");
      return;
    }

    const cardElement = cardNumberElementRef.current;
    if (!cardElement) {
      setError("Card details element not found.");
      return;
    }

    if (!isFieldComplete.cardNumber || !isFieldComplete.cardExpiry || !isFieldComplete.cardCvc) {
      setError("Please fill in complete card number, expiration date, and security code.");
      return;
    }

    setLoading(true);

    try {
      // Authorize payment (matching Dahrtours: capture_method: 'manual')
      const { paymentIntent, error: stripeError } = await stripe.confirmCardPayment(
        clientSecret,
        {
          payment_method: {
            card: cardElement,
            billing_details: {
              name: billingName.trim() || defaultBillingName || "Guest Traveller",
              email: contact.email || undefined,
              phone: contact.phone || undefined,
            },
          },
        }
      );

      if (stripeError) {
        setError(stripeError.message || "Payment authorization failed.");
        setLoading(false);
        return;
      }

      // Exact Dahrtours check: on success when status is requires_capture or succeeded
      if (
        paymentIntent &&
        (paymentIntent.status === "requires_capture" || paymentIntent.status === "succeeded")
      ) {
        if (onPaymentSuccess) {
          await onPaymentSuccess(paymentIntent);
        }
        setShow(false);
      } else {
        setError("Card authorization was not completed. Please try another card.");
      }
    } catch (err) {
      console.error("Payment error:", err);
      setError(err?.message || "Payment failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    if (loading) return;
    setShow(false);
    if (onClose) onClose();
  };

  if (!show) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 animate-fadeIn">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity"
        onClick={handleCancel}
      />

      {/* Modal Dialog (Matching Dahrtours structure with Dummy Flight design) */}
      <div className="relative w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl sm:p-8">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-50 text-brand-600">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="2" y="5" width="20" height="14" rx="2" />
                <line x1="2" y1="10" x2="22" y2="10" />
              </svg>
            </span>
            <div>
              <h3 className="font-bold text-ink">Complete Your Payment</h3>
              <p className="text-xs text-ink-muted">Secure two-step card authorization</p>
            </div>
          </div>
          {!loading && (
            <button
              type="button"
              onClick={handleCancel}
              className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-ink transition"
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M18 6L6 18M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>

        {/* Amount Summary */}
        <div className="my-5 flex items-center justify-between rounded-xl bg-brand-50/70 p-4 border border-brand-100">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-brand-700">Total Amount</span>
            <p className="text-xs text-ink-muted">Flight reservation &amp; hold</p>
          </div>
          <span className="text-2xl font-black text-brand-900">{formattedAmount}</span>
        </div>

        {/* Payment Form */}
        <form onSubmit={handlePayNow} className="space-y-4">
          {/* Cardholder Name */}
          <div>
            <label className="mb-1 block text-xs font-semibold text-ink-soft">
              Cardholder Name
            </label>
            <input
              type="text"
              value={billingName}
              onChange={(e) => setBillingName(e.target.value)}
              placeholder="Full name on card"
              required
              disabled={loading}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100 transition"
            />
          </div>

          {/* Row 1: Card Number */}
          <div>
            <label className="mb-1 block text-xs font-semibold text-ink-soft">
              Card Number
            </label>
            <div
              ref={cardNumberRef}
              className={`rounded-xl border bg-white px-3.5 py-3 transition focus-within:ring-2 ${
                fieldErrors.cardNumber
                  ? "border-red-300 focus-within:border-red-500 focus-within:ring-red-100"
                  : "border-slate-200 focus-within:border-brand-500 focus-within:ring-brand-100"
              }`}
            />
            {fieldErrors.cardNumber && (
              <p className="mt-1 text-xs text-red-600">{fieldErrors.cardNumber}</p>
            )}
          </div>

          {/* Row 2: Expiration Date & Security Code (CVC) side-by-side */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink-soft">
                Expiration Date
              </label>
              <div
                ref={cardExpiryRef}
                className={`rounded-xl border bg-white px-3.5 py-3 transition focus-within:ring-2 ${
                  fieldErrors.cardExpiry
                    ? "border-red-300 focus-within:border-red-500 focus-within:ring-red-100"
                    : "border-slate-200 focus-within:border-brand-500 focus-within:ring-brand-100"
                }`}
              />
              {fieldErrors.cardExpiry && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.cardExpiry}</p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-ink-soft">
                Security Code (CVC)
              </label>
              <div
                ref={cardCvcRef}
                className={`rounded-xl border bg-white px-3.5 py-3 transition focus-within:ring-2 ${
                  fieldErrors.cardCvc
                    ? "border-red-300 focus-within:border-red-500 focus-within:ring-red-100"
                    : "border-slate-200 focus-within:border-brand-500 focus-within:ring-brand-100"
                }`}
              />
              {fieldErrors.cardCvc && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.cardCvc}</p>
              )}
            </div>
          </div>

          {/* General Error Banner */}
          {error && (
            <div className="rounded-xl bg-red-50 p-3 text-xs text-red-600 border border-red-100">
              {error}
            </div>
          )}

          {/* Action Buttons */}
          <div className="space-y-2 pt-2">
            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full py-3.5 text-base font-bold shadow-md shadow-brand-600/15 disabled:opacity-70 transition flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  Authorizing Payment…
                </>
              ) : (
                `Pay Now (${formattedAmount})`
              )}
            </button>

            <button
              type="button"
              onClick={handleCancel}
              disabled={loading}
              className="w-full rounded-xl border border-slate-200 bg-white py-2.5 text-sm font-semibold text-ink-muted hover:bg-slate-50 hover:text-ink disabled:opacity-50 transition"
            >
              Cancel Payment
            </button>
          </div>

        </form>
      </div>
    </div>,
    document.body
  );
}
