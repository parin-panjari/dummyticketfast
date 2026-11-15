import React, { useState, useEffect, useRef } from "react";
import { useNavigate, Link } from "react-router-dom";
import { getBookingDetails } from "@services/flights";

export default function VerifyBookingModal({ open, onClose }) {
  const navigate = useNavigate();
  const [pnr, setPnr] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const inputRef = useRef(null);

  useEffect(() => {
    if (!open) return;

    setError("");
    const timer = setTimeout(() => {
      inputRef.current?.focus();
    }, 60);

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        onClose?.();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      clearTimeout(timer);
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = originalOverflow;
    };
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = async (e) => {
    e?.preventDefault();
    const trimmed = pnr.trim().toUpperCase();
    if (!trimmed) {
      setError("Please enter your Airline PNR or Booking Reference.");
      inputRef.current?.focus();
      return;
    }

    setLoading(true);
    setError("");

    try {
      const res = await getBookingDetails(trimmed);
      if (res?.data) {
        onClose?.();
        navigate(`/flights/booking/${encodeURIComponent(trimmed)}`);
      } else {
        setError("No reservation found for this reference. Please check your PNR.");
      }
    } catch (err) {
      setError(
        err?.response?.data?.message ||
        "Flight booking not found. Please verify your reference or PNR."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-slate-900/50 backdrop-blur-xs transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Modal Card */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="verify-booking-title"
        className="relative w-full max-w-md rounded-lg border border-slate-200 bg-white p-6 shadow-xl transition-all"
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-4 top-4 grid h-8 w-8 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition cursor-pointer"
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>

        {/* Modal Header */}
        <div className="flex items-start gap-3.5 pr-6">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-blue-50 text-blue-600">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
            </svg>
          </div>
          <div>
            <h3 id="verify-booking-title" className="text-base font-bold text-slate-900">
              Verify Flight Booking
            </h3>
            <p className="mt-0.5 text-xs text-slate-500 leading-relaxed">
              Enter your Airline PNR or Booking Reference to view verified flight details and download your ticket.
            </p>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="modal-pnr-input" className="block text-xs font-bold text-slate-700 mb-1.5">
              Airline PNR or Reference Code <span className="text-red-500">*</span>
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
                ref={inputRef}
                id="modal-pnr-input"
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
                    inputRef.current?.focus();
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
              Found on your booking confirmation or the top corner of your ticket.
            </p>
          </div>

          {/* Error Message */}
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

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className="h-11 w-full inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white text-sm font-bold shadow-sm transition cursor-pointer disabled:opacity-60"
          >
            {loading ? (
              <>
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                <span>Verifying reservation…</span>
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

          {/* Footer note */}
          <div className="pt-2 text-center text-xs text-slate-500 border-t border-slate-100">
            <span>Need to make a new reservation? </span>
            <Link
              to="/#flight-search"
              onClick={onClose}
              className="font-semibold text-blue-600 hover:text-blue-700 hover:underline"
            >
              Search flights
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
