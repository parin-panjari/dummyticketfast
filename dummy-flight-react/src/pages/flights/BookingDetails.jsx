import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useCustomerAuth } from "@context/CustomerAuthContext";
import { getBookingDetails } from "@services/flights";
import { downloadCustomerBookingDocument } from "@services/customer";
import { formatCurrencyAmount } from "@context/CurrencyContext";
import { trackAnalyticsEventOnce } from "../../analytics";

export default function BookingDetails() {
  const { isAuthenticated } = useCustomerAuth();
  const { identifier } = useParams();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [booking, setBooking] = useState(null);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  useEffect(() => {
    if (!identifier) {
      setError("No booking reference or PNR provided.");
      setLoading(false);
      return undefined;
    }

    let active = true;
    setLoading(true);
    setError("");

    getBookingDetails(identifier)
      .then((res) => {
        if (!active) return;
        if (res?.data) setBooking(res.data);
        else setError("Flight booking could not be found.");
      })
      .catch((err) => {
        if (!active) return;
        setError(err?.response?.data?.message || err?.message || "Could not retrieve booking details.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [identifier]);

  useEffect(() => {
    // Stripe and Razorpay server verification persist the captured state as `paid`.
    // A generic `confirmed` booking status is not enough to report a purchase.
    if (!booking || String(booking.status).toLowerCase() !== "paid") return;

    // This endpoint only returns confirmed bookings after the server verifies payment.
    const transactionId = booking.id ? String(booking.id) : "";
    const currency = String(booking.paymentCurrency || "").toUpperCase();
    const minorAmount = Number(booking.chargedAmountMinor);
    const decimals = Number.isInteger(Number(booking.paymentCurrencyDecimals))
      ? Number(booking.paymentCurrencyDecimals)
      : Number(booking.currencyDecimals ?? 2);
    // Only send purchase when the server provides the actual captured amount and currency.
    const value = booking.chargedAmountMinor != null && Number.isFinite(minorAmount)
      ? minorAmount / (10 ** decimals)
      : NaN;

    if (!transactionId || !currency || !Number.isFinite(value) || value <= 0) return;
    trackAnalyticsEventOnce(
      "purchase",
      { transaction_id: transactionId, value, currency },
      `purchase_${transactionId}`
    );
  }, [booking]);

  const handleDownloadPdf = async () => {
    const target = booking?.pnr || booking?.bookingReference || identifier;
    try {
      setDownloadingPdf(true);
      await downloadCustomerBookingDocument(target);
    } catch (err) {
      console.error("PDF download failed:", err);
      alert(err?.message || "Could not download ticket PDF.");
    } finally {
      setDownloadingPdf(false);
    }
  };

  if (loading) {
    return (
      <section className="bg-slate-50 px-4 py-16 sm:py-20">
        <div className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
          <h2 className="mt-5 text-lg font-bold text-slate-900">Loading your order…</h2>
          <p className="mt-2 text-sm text-slate-500">Retrieving your payment and itinerary details.</p>
        </div>
      </section>
    );
  }

  if (error || !booking) {
    return (
      <section className="bg-slate-50 px-4 py-16 sm:py-20">
        <div className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-red-50 text-red-600">
            <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10" />
              <path d="M12 8v4m0 4h.01" />
            </svg>
          </span>
          <h2 className="mt-5 text-xl font-bold text-slate-900">Booking not found</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-500">{error || "We could not find an order matching your reference."}</p>
          <Link to="/#flight-search" className="btn-primary mt-6 inline-flex justify-center px-5 py-3">
            Search flights
          </Link>
        </div>
      </section>
    );
  }

  const currency = String(booking.currency || "USD").toUpperCase();
  const paymentCurrency = String(booking.paymentCurrency || currency).toUpperCase();
  const paymentDecimals = Number(booking.paymentCurrencyDecimals ?? 2);
  const reservationFee = formatCurrencyAmount(Number(booking.totalPrice) || 0, {
    code: currency,
    decimals: Number(booking.currencyDecimals ?? 2),
  });
  const amountPaid = booking.chargedAmountMinor != null
    ? formatCurrencyAmount(Number(booking.chargedAmountMinor) / (10 ** paymentDecimals), {
        code: paymentCurrency,
        decimals: paymentDecimals,
      })
    : reservationFee;
  const isPaid = ["paid", "confirmed"].includes(String(booking.status).toLowerCase());

  return (
    <section className="min-h-[60vh] bg-slate-50 px-4 py-12 sm:py-16">
      <div className="mx-auto max-w-xl">
        <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <div className="px-6 pb-7 pt-9 text-center sm:px-10 sm:pt-11">
            <span className="mx-auto grid h-[72px] w-[72px] place-items-center rounded-full bg-emerald-50 text-emerald-600 ring-8 ring-emerald-50/60" aria-label="Success">
              <svg viewBox="0 0 24 24" className="h-9 w-9" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="m5 12.5 4.5 4.5L19 7" />
              </svg>
            </span>
            <p className="mt-6 text-xs font-bold uppercase tracking-[0.18em] text-emerald-700">{isPaid ? "Payment successful" : "Order status"}</p>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">Your order is confirmed</h1>
            <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-slate-500">
              Download your itinerary document below to view the travel details in your order.
            </p>
          </div>

          <div className="mx-6 border-t border-slate-100 sm:mx-10" />

          <div className="px-6 py-6 sm:px-10">
            <h2 className="text-base font-bold text-slate-900">Fare summary</h2>
            <div className="mt-4 space-y-3 text-sm">
              <div className="flex items-center justify-between gap-4 text-slate-600">
                <span>Reservation fee</span>
                <span className="font-semibold text-slate-900">{reservationFee}</span>
              </div>
              <div className="flex items-center justify-between gap-4 border-t border-slate-100 pt-3">
                <span className="font-semibold text-slate-900">Amount paid</span>
                <span className="text-lg font-bold text-slate-950">{amountPaid}</span>
              </div>
            </div>

            {!isAuthenticated && isPaid ? (
              <Link to={`/login?returnTo=${encodeURIComponent("/my-bookings")}`} className="mt-7 inline-flex w-full items-center justify-center rounded-xl bg-blue-600 px-5 py-4 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700">
                Sign in to download your document
              </Link>
            ) : <button
              type="button"
              disabled={downloadingPdf || !isPaid}
              onClick={handleDownloadPdf}
              className="mt-7 inline-flex w-full items-center justify-center gap-2.5 rounded-xl bg-blue-600 px-5 py-4 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700 active:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {downloadingPdf ? (
                <span className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
              ) : (
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="7 10 12 15 17 10" />
                  <line x1="12" y1="15" x2="12" y2="3" />
                </svg>
              )}
              {downloadingPdf ? "Preparing your itinerary…" : "Download itinerary PDF"}
            </button>}
          </div>
        </div>
      </div>
    </section>
  );
}
