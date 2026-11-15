import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useCustomerAuth } from "@context/CustomerAuthContext";
import { getCustomerBookings } from "@services/customer";
import { downloadBookingPdf } from "@services/flights";
import { flightDate, flightSegments } from "@utils/format";
import { formatCurrencyAmount } from "@context/CurrencyContext";

export default function MyBookings() {
  const { customer, isAuthenticated, loading: authLoading } = useCustomerAuth();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [downloadingId, setDownloadingId] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [copiedId, setCopiedId] = useState(null);

  const navigate = useNavigate();

  useEffect(() => {
    if (authLoading) return;

    if (!isAuthenticated) {
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    setError("");

    getCustomerBookings()
      .then((res) => {
        if (!active) return;
        setBookings(res?.data || []);
      })
      .catch((err) => {
        if (!active) return;
        setError(err?.message || "Failed to load bookings.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isAuthenticated, authLoading]);

  const money = (val, currency = "USD") => formatCurrencyAmount(val, { code: currency, decimals: 2 });

  const handleDownloadPdf = async (identifier, e) => {
    e.stopPropagation();
    try {
      setDownloadingId(identifier);
      await downloadBookingPdf(identifier);
    } catch (err) {
      console.error("PDF download failed:", err);
      alert(err?.message || "Could not download PDF ticket. Please try again.");
    } finally {
      setDownloadingId(null);
    }
  };

  const handleCopy = (text, id, e) => {
    e.stopPropagation();
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    }
  };

  // Filter bookings by search term
  const filteredBookings = useMemo(() => {
    if (!searchQuery.trim()) return bookings;
    const q = searchQuery.toLowerCase().trim();
    return bookings.filter((b) => {
      const pnr = (b.pnr || "").toLowerCase();
      const ref = (b.bookingReference || b.id || "").toLowerCase();
      const tx = (b.transactionId || "").toLowerCase();
      const airline = (b.flight?.airline || "").toLowerCase();
      return pnr.includes(q) || ref.includes(q) || tx.includes(q) || airline.includes(q);
    });
  }, [bookings, searchQuery]);

  if (authLoading || loading) {
    return (
      <section className="bg-slate-50 py-16 min-h-[70vh]">
        <div className="container-px max-w-6xl mx-auto">
          <div className="mx-auto max-w-md rounded-2xl border border-slate-100 bg-white p-12 text-center shadow-sm">
            <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-brand-600 border-t-transparent" />
            <h3 className="mt-4 text-base font-bold text-ink">Loading your bookings…</h3>
            <p className="mt-1 text-sm text-ink-muted">Retrieving verified reservation history.</p>
          </div>
        </div>
      </section>
    );
  }

  if (!isAuthenticated) {
    return (
      <section className="bg-slate-50 py-16 min-h-[70vh]">
        <div className="container-px max-w-md mx-auto">
          <div className="rounded-2xl border border-slate-100 bg-white p-10 text-center shadow-sm">
            <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-brand-50 text-brand-600">
              <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
            </div>
            <h2 className="mt-4 text-xl font-bold text-ink">Sign in to view your bookings</h2>
            <p className="mt-2 text-sm text-ink-muted">
              Bookings are automatically associated with your email when you make a reservation.
            </p>
            <Link to="/#flight-search" className="btn-primary mt-6 inline-block">
              Book a Flight Reservation
            </Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="bg-slate-50 py-10 min-h-[75vh]">
      <div className="container-px max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black text-ink sm:text-3xl">My Bookings</h1>
          </div>
          <Link to="/#flight-search" className="btn-primary">
            + Book Another Flight
          </Link>
        </div>

        {error && (
          <div className="mb-6 rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-600">
            {error}
          </div>
        )}

        {/* Empty State */}
        {bookings.length === 0 ? (
          <div className="rounded-2xl border border-slate-100 bg-white p-12 text-center shadow-sm">
            <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-slate-100 text-slate-400">
              <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="2" y="7" width="20" height="15" rx="2" ry="2" />
                <polyline points="17 2 12 7 7 2" />
              </svg>
            </div>
            <h3 className="mt-4 text-base font-bold text-ink">No bookings found yet</h3>
            <p className="mt-1 text-sm text-ink-muted">
              You haven't reserved any flights with this account yet.
            </p>
            <Link to="/#flight-search" className="btn-primary mt-6 inline-block">
              Search Flights Now
            </Link>
          </div>
        ) : (
          /* Table Card Container */
          <div className="rounded-2xl border border-slate-100 bg-white shadow-sm overflow-hidden">
            {/* Table Search & Controls Bar */}
            <div className="flex flex-wrap items-center justify-between gap-4 p-4 border-b border-slate-100 bg-white">
              <div className="relative w-full sm:w-72">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-slate-400">
                  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="11" cy="11" r="8" />
                    <line x1="21" y1="21" x2="16.65" y2="16.65" />
                  </svg>
                </span>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search PNR, Reference, Airline…"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2 pl-9 pr-3 text-xs text-ink placeholder:text-slate-400 focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-100 transition"
                />
              </div>

              <div className="text-xs text-ink-muted">
                Showing <strong className="text-ink">{filteredBookings.length}</strong> of{" "}
                <strong className="text-ink">{bookings.length}</strong> reservation(s)
              </div>
            </div>

            {/* Bookings Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50/70 border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                  <tr>
                    <th scope="col" className="px-5 py-3.5">
                      Booking ID
                    </th>
                    <th scope="col" className="px-5 py-3.5">
                      Flight / Route
                    </th>
                    <th scope="col" className="px-5 py-3.5">
                      Travel Date
                    </th>
                    <th scope="col" className="px-5 py-3.5">
                      Transaction ID
                    </th>
                    <th scope="col" className="px-5 py-3.5">
                      Amount
                    </th>
                    <th scope="col" className="px-5 py-3.5">
                      Status
                    </th>
                    <th scope="col" className="px-5 py-3.5 text-center">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-ink">
                  {filteredBookings.map((b) => {
                    const segments = flightSegments(b.flight);
                    const outbound = segments[0] || {};
                    const dep = outbound.departure || {};
                    const arr = outbound.arrival || {};
                    const isPaid = b.status === "paid";
                    const targetIdentifier = b.pnr || b.bookingReference || b.id;
                    const isDownloading = downloadingId === targetIdentifier;

                    return (
                      <tr
                        key={b.id}
                        className="hover:bg-slate-50/60 transition cursor-pointer"
                        onClick={() => navigate(`/flights/booking/${targetIdentifier}`)}
                      >
                        {/* 1. Booking ID & PNR */}
                        <td className="px-5 py-4 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-medium">
                              {b.pnr || "—"}
                            </span>
                            <span className="text-xs text-ink-muted font-mono">
                              {b.bookingReference || b.id}
                            </span>
                          </div>
                        </td>

                        {/* 2. Route & Airline */}
                        <td className="px-5 py-4 whitespace-nowrap">
                          <div className="flex items-center gap-2.5">
                            {b.flight?.airlineLogo ? (
                              <img
                                src={b.flight.airlineLogo}
                                alt=""
                                className="h-6 w-6 rounded object-contain border border-slate-100 p-0.5"
                              />
                            ) : (
                              <span className="grid h-6 w-6 place-items-center rounded bg-slate-100 text-[10px] font-bold text-ink">
                                {(b.flight?.airlineCode || "FL").slice(0, 2)}
                              </span>
                            )}
                            <div>
                              <p className="text-xs font-bold text-ink">
                                {dep.code || "DEP"} → {arr.code || "ARR"}
                              </p>
                              <p className="text-[11px] text-ink-muted">
                                {b.flight?.airline || "Flight"} · {b.flight?.airlineCode}
                              </p>
                            </div>
                          </div>
                        </td>

                        {/* 3. Travel Date */}
                        <td className="px-5 py-4 whitespace-nowrap">
                          <p className="text-xs font-semibold text-ink">
                            {dep.time ? flightDate(dep.time) : new Date(b.createdAt).toLocaleDateString()}
                          </p>
                          <p className="text-[10px] text-ink-muted">
                            Booked: {new Date(b.createdAt).toLocaleDateString()}
                          </p>
                        </td>

                        {/* 4. Transaction ID */}
                        <td className="px-5 py-4 whitespace-nowrap">
                          {b.transactionId ? (
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono text-xs text-ink-soft bg-slate-50 px-2 py-0.5 rounded border border-slate-200/60 max-w-[140px] truncate" title={b.transactionId}>
                                {b.transactionId}
                              </span>
                              <button
                                type="button"
                                title="Copy Transaction ID"
                                onClick={(e) => handleCopy(b.transactionId, `tx-${b.id}`, e)}
                                className="text-slate-400 hover:text-ink transition p-1"
                              >
                                {copiedId === `tx-${b.id}` ? (
                                  <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 text-emerald-600" fill="none" stroke="currentColor" strokeWidth="2.5">
                                    <polyline points="20 6 9 17 4 12" />
                                  </svg>
                                ) : (
                                  <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2">
                                    <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                                  </svg>
                                )}
                              </button>
                            </div>
                          ) : (
                            <span className="text-xs text-ink-muted">—</span>
                          )}
                        </td>

                        {/* 5. Amount */}
                        <td className="px-5 py-4 whitespace-nowrap">
                          <span className="text-sm font-extrabold text-ink">
                            {money(
                              b.chargedAmountMinor == null
                                ? b.totalPrice
                                : b.chargedAmountMinor / (10 ** (b.paymentCurrencyDecimals ?? 2)),
                              b.paymentCurrency || b.currency
                            )}
                          </span>
                        </td>

                        {/* 6. Status */}
                        <td className="px-5 py-4 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                              isPaid
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-200/60"
                                : "bg-amber-50 text-amber-700 border border-amber-200/60"
                            }`}
                          >
                            <span className={`h-1.5 w-1.5 rounded-full ${isPaid ? "bg-emerald-500" : "bg-amber-500"}`} />
                            {isPaid ? "Paid" : "Pending"}
                          </span>
                        </td>

                        {/* 7. Action Buttons (Eye & Download PDF) */}
                        <td className="px-5 py-4 whitespace-nowrap text-center">
                          <div className="flex items-center justify-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                            {/* Eye Button: View Details */}
                            <Link
                              to={`/flights/booking/${targetIdentifier}`}
                              title="View Booking Details"
                              className="grid h-8 w-8 place-items-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:border-brand-300 hover:bg-brand-50 hover:text-brand-600 transition shadow-sm"
                            >
                              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                                <circle cx="12" cy="12" r="3" />
                              </svg>
                            </Link>

                            {/* Download PDF Button */}
                            <button
                              type="button"
                              disabled={isDownloading}
                              onClick={(e) => handleDownloadPdf(targetIdentifier, e)}
                              title="Download Ticket PDF"
                              className="grid h-8 w-8 place-items-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 transition shadow-sm disabled:opacity-50"
                            >
                              {isDownloading ? (
                                <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-emerald-600 border-t-transparent" />
                              ) : (
                                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
                                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                                  <polyline points="7 10 12 15 17 10" />
                                  <line x1="12" y1="15" x2="12" y2="3" />
                                </svg>
                              )}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
