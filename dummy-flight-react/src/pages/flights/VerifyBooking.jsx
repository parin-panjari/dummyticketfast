import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { getBookingDetails } from "@services/flights";

export default function VerifyBooking() {
  const navigate = useNavigate();
  const [pnr, setPnr] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e?.preventDefault();
    const trimmed = pnr.trim().toUpperCase();
    if (!trimmed) {
      setError("Please enter your DummyTicketFast booking reference.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const res = await getBookingDetails(trimmed);
      if (res?.data) {
        navigate(`/flights/booking/${encodeURIComponent(trimmed)}`);
      } else {
        setError("No order was found for this reference. Check the reference and try again.");
      }
    } catch (err) {
      setError(
        err?.response?.data?.message ||
        "We could not find an order for that reference. Please check it and try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="bg-slate-50 py-12 sm:py-16">
      <div className="container-px max-w-xl mx-auto">
        {/* Verification Card */}
        <div className="rounded-lg border border-slate-200/90 bg-white p-6 sm:p-8 shadow-xs">
          <div className="text-center">
            <div className="mx-auto grid h-12 w-12 place-items-center rounded-lg bg-blue-50 text-blue-600">
              <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
            </div>
            <h1 className="mt-4 text-xl sm:text-2xl font-extrabold text-slate-900">
              Look Up Your Order
            </h1>
            <p className="mt-1.5 text-sm text-slate-500 max-w-md mx-auto">
              Find a DummyTicketFast order using its booking reference. This lookup does not check reservation status with an airline.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="mt-8 space-y-4">
            <div>
              <label htmlFor="verify-page-pnr" className="block text-xs font-bold text-slate-700 mb-1.5">
                DummyTicketFast Booking Reference <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="4" width="18" height="16" rx="2" />
                    <line x1="7" y1="8" x2="17" y2="8" />
                    <line x1="7" y1="12" x2="17" y2="12" />
                    <line x1="7" y1="16" x2="13" y2="16" />
                  </svg>
                </span>
                <input
                  id="verify-page-pnr"
                  type="text"
                  value={pnr}
                  onChange={(e) => {
                    setPnr(e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, ""));
                    if (error) setError("");
                  }}
                  maxLength={24}
                  placeholder="e.g. PDX5ZT or DF-PDX5ZT"
                  className="h-11 w-full rounded-lg border border-slate-200 bg-white pl-10 pr-9 text-sm font-semibold uppercase tracking-wider text-slate-900 placeholder:text-xs placeholder:normal-case placeholder:font-normal placeholder:tracking-normal placeholder:text-slate-400 focus:border-blue-600 focus:ring-1 focus:ring-blue-600 outline-none transition"
                />
                {pnr && (
                  <button
                    type="button"
                    onClick={() => {
                      setPnr("");
                      setError("");
                    }}
                    className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
                      <line x1="18" y1="6" x2="6" y2="18" />
                      <line x1="6" y1="6" x2="18" y2="18" />
                    </svg>
                  </button>
                )}
              </div>
              <p className="mt-1.5 text-[11px] text-slate-500">
                Find this reference in your DummyTicketFast order confirmation.
              </p>
            </div>

            {error && (
              <div className="flex items-start gap-2 rounded-lg bg-red-50 border border-red-200/80 p-3 text-xs text-red-700">
                <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 text-red-500 mt-0.5" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="8" x2="12" y2="12" />
                  <line x1="12" y1="16" x2="12.01" y2="16" />
                </svg>
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="h-11 w-full inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white text-sm font-bold shadow-sm transition cursor-pointer disabled:opacity-60"
            >
              {loading ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  <span>Looking up order…</span>
                </>
              ) : (
                <>
                  <span>Verify & View Booking</span>
                  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M5 12h14M12 5l7 7-7 7" />
                  </svg>
                </>
              )}
            </button>
          </form>

          {/* Trust Highlights */}
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-3 border-t border-slate-100 pt-6 text-center">
            <div className="p-2">
              <p className="text-xs font-bold text-slate-800">Order reference</p>
              <p className="mt-0.5 text-[11px] text-slate-500">For DummyTicketFast order lookup</p>
            </div>
            <div className="p-2">
              <p className="text-xs font-bold text-slate-800">Itinerary PDF</p>
              <p className="mt-0.5 text-[11px] text-slate-500">Download your order document</p>
            </div>
            <div className="p-2">
              <p className="text-xs font-bold text-slate-800">Global Access</p>
              <p className="mt-0.5 text-[11px] text-slate-500">No account required</p>
            </div>
          </div>
        </div>

        {/* Back Link */}
        <div className="mt-6 text-center">
          <Link
            to="/#flight-search"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
          >
            <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M15 19l-7-7 7-7" />
            </svg>
            Search flight options
          </Link>
        </div>
      </div>
    </section>
  );
}
