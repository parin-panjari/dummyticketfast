import { useCallback, useEffect, useState } from "react";
import {
  createRazorpayOrder,
  prepareRazorpayPayment,
  verifyRazorpayPayment,
  updateReviewFlight,
  getReviewFlight,
} from "@services/flights";
import { formatCurrencyAmount } from "@context/CurrencyContext";

const loadRazorpay = () => new Promise((resolve, reject) => {
  if (window.Razorpay) return resolve(window.Razorpay);
  const script = document.createElement("script");
  script.src = "https://checkout.razorpay.com/v1/checkout.js";
  script.async = true;
  script.onload = () => window.Razorpay ? resolve(window.Razorpay) : reject(new Error("Razorpay Checkout could not be loaded"));
  script.onerror = () => reject(new Error("Could not load Razorpay Checkout"));
  document.body.appendChild(script);
});

export default function RazorpayWrapper({ show, setShow, reviewId, passengers = [], email = "", contact = {}, onPaymentSuccess }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [quote, setQuote] = useState(null);

  const launchCheckout = useCallback(async (order) => {
    if (!order?.orderId || !order?.keyId) throw new Error("The server did not return a valid payment order.");
    const Razorpay = await loadRazorpay();
    const checkout = new Razorpay({
      key: order.keyId,
      order_id: order.orderId,
      amount: order.amount,
      currency: order.currency,
      name: "DummyTicketFast",
      description: "Flight reservation",
      prefill: { email: order.customer?.email || email.trim() },
      theme: { color: "#2563eb" },
      handler: async (result) => {
        try {
          setLoading(true);
          const verified = await verifyRazorpayPayment({
            attemptId: order.attemptId,
            orderId: result.razorpay_order_id,
            paymentId: result.razorpay_payment_id,
            signature: result.razorpay_signature,
          });
          if (verified?.data?.status === "paid") {
            setShow(false);
            await onPaymentSuccess?.(verified.data);
            return;
          }

          // A captured payment may arrive after the Checkout callback. The signed
          // webhook and booking read API remain authoritative for confirmation.
          for (let i = 0; i < 20; i += 1) {
            await new Promise((resolve) => setTimeout(resolve, 1500));
            const current = await getReviewFlight(reviewId);
            if (current?.data?.status === "paid") {
              setShow(false);
              await onPaymentSuccess?.(current.data);
              return;
            }
          }
          setError("Payment is being confirmed. Keep this page open and check your booking again shortly.");
        } catch (err) {
          setError(err?.message || "Payment confirmation is still processing. Please check your booking shortly.");
        } finally {
          setLoading(false);
        }
      },
      modal: { ondismiss: () => setShow(false) },
    });
    checkout.open();
  }, [email, onPaymentSuccess, reviewId, setShow]);

  useEffect(() => {
    if (!show) {
      setLoading(false);
      setError("");
      setQuote(null);
      return undefined;
    }
    if (!reviewId) {
      setError("Please return to flight search and select the flight again.");
      return undefined;
    }

    let active = true;
    const prepare = async () => {
      setLoading(true);
      setError("");
      setQuote(null);
      try {
        await updateReviewFlight(reviewId, { passengers, email: email.trim(), contact });
        const response = await prepareRazorpayPayment({ reviewId });
        if (!active) return;
        if (response?.data?.mode === "inr-fallback") {
          setQuote(response.data.quote);
          return;
        }
        await launchCheckout(response?.data?.order);
      } catch (err) {
        if (active) setError(err?.message || "Could not prepare Razorpay Checkout.");
      } finally {
        if (active) setLoading(false);
      }
    };
    prepare();
    return () => { active = false; };
  }, [show, reviewId, launchCheckout]);

  const confirmFallback = async () => {
    if (!quote || !reviewId) return;
    setLoading(true);
    setError("");
    try {
      const response = await createRazorpayOrder({ reviewId, quoteId: quote.id });
      setQuote(null);
      await launchCheckout(response?.data);
    } catch (err) {
      if (err?.status === 410) {
        try {
          const refreshed = await prepareRazorpayPayment({ reviewId });
          if (refreshed?.data?.mode === "inr-fallback") setQuote(refreshed.data.quote);
          else {
            setQuote(null);
            await launchCheckout(refreshed?.data?.order);
          }
          return;
        } catch (refreshError) {
          setError(refreshError?.message || "Could not refresh the conversion quote.");
          return;
        }
      }
      setError(err?.message || "Could not create the payment order.");
    } finally {
      setLoading(false);
    }
  };

  if (!show || (!loading && !error && !quote)) return null;

  const sourceAmount = quote
    ? formatCurrencyAmount(quote.sourceAmountMinor / (10 ** quote.sourceDecimals), { code: quote.sourceCurrency, decimals: quote.sourceDecimals })
    : "";
  const inrAmount = quote
    ? formatCurrencyAmount(quote.paymentAmount, { code: "INR", decimals: quote.paymentDecimals })
    : "";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="presentation">
      <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm" />
      <div className="relative max-h-[90vh] w-full max-w-md overflow-auto rounded-2xl bg-white p-6 text-left shadow-2xl">
        {quote && !loading && !error ? (
          <>
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-amber-50 text-xl text-amber-700" aria-hidden="true">₹</span>
            <h3 className="mt-4 text-lg font-bold text-ink">Confirm payment in Indian Rupees</h3>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">
              Your reservation fee is <strong className="text-ink">{sourceAmount}</strong>. International-currency payment is unavailable for this transaction, so the payment will be processed in INR.
            </p>
            <dl className="mt-5 space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
              <div className="flex justify-between gap-4"><dt className="text-ink-muted">Quoted rate</dt><dd className="text-right font-semibold text-ink">1 {quote.sourceCurrency} = ₹{Number(quote.rate).toFixed(4)} INR</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-ink-muted">Rate date</dt><dd className="text-right font-semibold text-ink">{quote.rateDate}</dd></div>
              <div className="flex justify-between gap-4 border-t border-slate-200 pt-3"><dt className="font-bold text-ink">Total payable</dt><dd className="text-right text-lg font-extrabold text-ink">{inrAmount}</dd></div>
            </dl>
            <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row">
              <button type="button" onClick={() => setShow(false)} className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-ink-soft hover:bg-slate-50">Cancel</button>
              <button type="button" onClick={confirmFallback} className="btn-primary flex-1 py-3 text-sm font-bold">Continue with {inrAmount}</button>
            </div>
          </>
        ) : (
          <div className="text-center">
            {loading ? <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-brand-600 border-t-transparent" /> : null}
            <h3 className="mt-3 text-base font-bold text-ink">{loading ? "Connecting to Razorpay…" : "Payment could not start"}</h3>
            {error ? <p className="mt-2 text-sm text-red-600">{error}</p> : <p className="mt-2 text-sm text-ink-muted">Your booking is not confirmed until payment is verified.</p>}
            {!loading && <button type="button" className="btn-primary mt-4 w-full py-2.5" onClick={() => setShow(false)}>Close</button>}
          </div>
        )}
      </div>
    </div>
  );
}
