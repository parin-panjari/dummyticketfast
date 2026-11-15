import { useEffect, useState, useCallback, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Icon from "@components/admin/Icon";
import StatusBadge from "@components/admin/StatusBadge";
import Modal from "@components/admin/Modal";
import useOnClickOutside from "@hooks/useOnClickOutside";
import { flightDate, flightTime } from "@utils/format";
import {
  getAdminUserById,
  updateAdminUserStatus,
} from "@services/adminUsers";
import { downloadAdminTicketPdf } from "@services/adminBookings";
import { formatCurrencyAmount } from "@context/CurrencyContext";

export default function UserDetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");

  const [selectedBooking, setSelectedBooking] = useState(null);
  const [downloadingId, setDownloadingId] = useState("");
  const [actionBusy, setActionBusy] = useState(false);
  const [copiedKey, setCopiedKey] = useState("");

  // 3-dots action menu
  const [activeMenuId, setActiveMenuId] = useState(null);
  const menuRef = useRef(null);
  useOnClickOutside(menuRef, () => setActiveMenuId(null));

  const loadUserDetails = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError("");
    try {
      const res = await getAdminUserById(id);
      if (res?.data) {
        setUser(res.data.user);
        setBookings(res.data.bookings || []);
      }
    } catch (err) {
      console.error("Failed to load user details:", err);
      setError(err?.message || "Could not load user profile");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadUserDetails();
  }, [loadUserDetails]);

  // Toggle user status
  const handleToggleStatus = async () => {
    if (!user) return;
    setActionBusy(true);
    const newStatus = user.status === "active" ? "inactive" : "active";
    setFeedback("");
    try {
      const res = await updateAdminUserStatus(user.id, newStatus);
      if (res?.success) {
        setUser((prev) => ({ ...prev, status: newStatus }));
        setFeedback(`Customer status updated to "${newStatus}"`);
      }
    } catch (err) {
      setError(err?.message || "Failed to update status");
    } finally {
      setActionBusy(false);
      setTimeout(() => setFeedback(""), 4000);
    }
  };

  // Download PDF
  const handleDownloadPdf = async (e, identifier) => {
    e?.stopPropagation();
    setActiveMenuId(null);
    if (!identifier) return;
    setDownloadingId(identifier);
    try {
      await downloadAdminTicketPdf(identifier);
    } catch (err) {
      setError("Failed to download ticket PDF: " + (err?.message || ""));
    } finally {
      setDownloadingId("");
    }
  };

  // Copy helper
  const copyToClipboard = (text, key) => {
    if (!text) return;
    navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(""), 2000);
  };

  const formatDateTime = (raw) => {
    if (!raw) return "—";
    const d = new Date(raw);
    if (isNaN(d.getTime())) return String(raw);
    return d.toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getRouteInfo = (flight) => {
    if (!flight) {
      return { depCode: "—", arrCode: "—", airline: "Flight", flightNum: "", timeStr: "", logo: "" };
    }

    const depCode =
      flight.departure?.code ||
      flight.departure?.airportCode ||
      flight.legs?.[0]?.departure?.code ||
      flight.legs?.[0]?.departure?.airportCode ||
      flight.segments?.[0]?.departure?.code ||
      flight.origin ||
      "—";

    const lastLeg = Array.isArray(flight.legs) && flight.legs.length > 0 ? flight.legs[flight.legs.length - 1] : null;
    const lastSeg = Array.isArray(flight.segments) && flight.segments.length > 0 ? flight.segments[flight.segments.length - 1] : null;

    const arrCode =
      flight.arrival?.code ||
      flight.arrival?.airportCode ||
      lastLeg?.arrival?.code ||
      lastLeg?.arrival?.airportCode ||
      lastSeg?.arrival?.code ||
      flight.destination ||
      "—";

    const airline =
      flight.airline ||
      flight.legs?.[0]?.airline ||
      flight.segments?.[0]?.legs?.[0]?.airline ||
      "Airline";

    const flightNum =
      flight.flightNumber ||
      flight.legs?.[0]?.flightNumber ||
      flight.segments?.[0]?.legs?.[0]?.flightNumber ||
      (flight.airlineCode ? `#${flight.airlineCode}` : "");

    const rawTime =
      flight.departure?.time ||
      flight.legs?.[0]?.departure?.time ||
      flight.segments?.[0]?.departure?.time ||
      "";

    let timeStr = "";
    if (rawTime) {
      const d = flightDate(rawTime);
      const t = flightTime(rawTime);
      timeStr = [d, t].filter(Boolean).join(" · ");
    }

    const logo =
      flight.airlineLogo ||
      flight.legs?.[0]?.airlineLogo ||
      flight.segments?.[0]?.legs?.[0]?.airlineLogo ||
      "";

    return { depCode, arrCode, airline, flightNum, timeStr, logo };
  };

  if (loading) {
    return (
      <div className="grid min-h-[50vh] place-items-center">
        <div className="flex flex-col items-center gap-2">
          <span className="h-8 w-8 animate-spin rounded-full border-2 border-brand-200 border-t-brand-600" />
          <p className="text-xs font-medium text-ink-muted">Loading user profile...</p>
        </div>
      </div>
    );
  }

  if (error && !user) {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => navigate("/admin/users")}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-600 hover:text-brand-700"
        >
          ← Back to Accounts
        </button>
        <div className="rounded-2xl border border-red-100 bg-red-50 p-6 text-center text-sm text-red-700">
          <p className="font-bold">Failed to load customer profile</p>
          <p className="mt-1 text-xs">{error}</p>
        </div>
      </div>
    );
  }

  const initial = (user?.email || "?").charAt(0).toUpperCase();

  return (
    <div className="space-y-6">
      {/* Top Navigation & Actions */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate("/admin/users")}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-ink shadow-sm transition hover:bg-slate-50"
          >
            ← Back to Accounts
          </button>
        </div>
        <button
          type="button"
          onClick={loadUserDetails}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-ink shadow-sm hover:bg-slate-50 transition"
        >
          <Icon name="refresh" className="h-3.5 w-3.5 text-ink-muted" />
          Refresh
        </button>
      </div>

      {/* Feedback Messages */}
      {feedback && (
        <div className="flex items-center justify-between gap-2 rounded-xl bg-green-50 px-4 py-3 text-sm text-green-800 ring-1 ring-green-200">
          <div className="flex items-center gap-2">
            <Icon name="check" className="h-4 w-4 text-green-600" />
            <span>{feedback}</span>
          </div>
          <button type="button" onClick={() => setFeedback("")} className="text-green-600 hover:text-green-800">
            <Icon name="close" className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Customer Profile Card */}
      <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <span className="grid h-14 w-14 flex-shrink-0 place-items-center rounded-2xl bg-brand-50 text-xl font-extrabold text-brand-700 border border-brand-100">
              {initial}
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-extrabold text-ink sm:text-xl">{user?.email}</h2>
                <button
                  type="button"
                  title="Copy Email"
                  onClick={() => copyToClipboard(user?.email, "user_email")}
                  className="text-ink-muted hover:text-ink transition p-1"
                >
                  <Icon name="copy" className="h-4 w-4" />
                </button>
                {copiedKey === "user_email" && (
                  <span className="text-[11px] text-green-600 font-semibold">Copied!</span>
                )}
              </div>
              <p className="mt-0.5 text-xs text-ink-muted">
                First reservation placed on {formatDateTime(user?.firstBookingAt)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-bold text-brand-700">
              Customer Account
            </span>
          </div>
        </div>

        {/* Quick Summary Grid */}
        <div className="mt-6 grid grid-cols-2 gap-4 border-t border-slate-100 pt-5 sm:grid-cols-4">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
              Total Reservations
            </span>
            <p className="mt-1 text-base font-bold text-brand-600">
              {bookings.length} {bookings.length === 1 ? "Booking" : "Bookings"}
            </p>
          </div>
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
              Total Revenue
            </span>
            <p className="mt-1 text-base font-bold text-ink font-mono">
              {formatCurrencyAmount(user?.totalSpent ?? 0, { code: "USD", decimals: 2 })}
            </p>
          </div>
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
              Most Recent Booking
            </span>
            <p className="mt-1 text-xs font-bold text-ink">
              {user?.lastBookingAt ? formatDateTime(user.lastBookingAt) : "—"}
            </p>
          </div>
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
              First Booking
            </span>
            <p className="mt-1 text-xs font-bold text-ink">
              {user?.firstBookingAt ? formatDateTime(user.firstBookingAt) : "—"}
            </p>
          </div>
        </div>
      </div>

      {/* Bookings Table Card */}
      <div className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-6 py-4 flex items-center justify-between">
          <div>
            <h3 className="text-base font-extrabold text-ink">Bookings Made</h3>
            <p className="text-xs text-ink-muted">
              All flight reservations created by {user?.email}
            </p>
          </div>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-ink">
            {bookings.length} Total
          </span>
        </div>

        {bookings.length === 0 ? (
          <div className="grid min-h-[240px] place-items-center p-8 text-center">
            <div className="max-w-sm">
              <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-slate-100 text-ink-soft">
                <Icon name="ticket" className="h-6 w-6" />
              </span>
              <h4 className="mt-3 text-sm font-bold text-ink">No bookings made yet</h4>
              <p className="mt-1 text-xs text-ink-muted">
                This customer has not completed any flight reservations.
              </p>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/60 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  <th className="py-3.5 pl-6 pr-4">PNR</th>
                  <th className="py-3.5 px-4">Flight & Route</th>
                  <th className="py-3.5 px-4">Travellers</th>
                  <th className="py-3.5 px-4">Amount</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Booked Date</th>
                  <th className="py-3.5 pl-4 pr-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bookings.map((b) => {
                  const pnr = b.pnr || b.bookingReference || "—";
                  const routeInfo = getRouteInfo(b.flight);
                  const isPdfDownloading = downloadingId === (b.pnr || b.bookingReference);

                  return (
                    <tr
                      key={b.id}
                      className="group transition hover:bg-slate-50/80 cursor-pointer"
                      onClick={() => setSelectedBooking(b)}
                    >
                      {/* 1. PNR only */}
                      <td className="py-4 pl-6 pr-4 align-middle whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-medium">
                            {pnr}
                          </span>
                          <button
                            type="button"
                            title="Copy PNR"
                            onClick={(e) => {
                              e.stopPropagation();
                              copyToClipboard(pnr, `pnr_${b.id}`);
                            }}
                            className="text-ink-muted hover:text-ink transition p-1"
                          >
                            <Icon name="copy" className="h-3.5 w-3.5" />
                          </button>
                          {copiedKey === `pnr_${b.id}` && (
                            <span className="text-[10px] text-green-600 font-semibold">Copied!</span>
                          )}
                        </div>
                      </td>

                      {/* 2. Route & Airline */}
                      <td className="py-4 px-4 align-middle whitespace-nowrap">
                        <div className="flex items-center gap-2.5">
                          {routeInfo.logo ? (
                            <img
                              src={routeInfo.logo}
                              alt=""
                              className="h-7 w-7 rounded-lg object-contain border border-slate-100 p-0.5 bg-white flex-shrink-0"
                              onError={(e) => {
                                e.target.style.display = "none";
                              }}
                            />
                          ) : (
                            <span className="grid h-7 w-7 flex-shrink-0 place-items-center rounded-lg bg-slate-100 text-[10px] font-bold text-ink">
                              {(b.flight?.airlineCode || "FL").slice(0, 2)}
                            </span>
                          )}
                          <div>
                            <p className="text-xs font-bold text-ink flex items-center gap-1.5">
                              <span>{routeInfo.depCode}</span>
                              <span className="text-ink-muted font-normal">→</span>
                              <span>{routeInfo.arrCode}</span>
                            </p>
                            <p className="text-[11px] text-ink-muted">
                              {routeInfo.airline}
                              {routeInfo.flightNum ? ` · ${routeInfo.flightNum}` : ""}
                            </p>
                            {routeInfo.timeStr && (
                              <p className="text-[10px] text-ink-muted">{routeInfo.timeStr}</p>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* 3. Travellers */}
                      <td className="py-4 px-4 align-middle whitespace-nowrap">
                        <p className="text-xs font-semibold text-ink">
                          {b.passengerCount || b.passengers?.length || 1} Pax
                        </p>
                      </td>

                      {/* 4. Amount */}
                      <td className="py-4 px-4 align-middle whitespace-nowrap">
                        <p className="text-xs font-bold text-ink">
                          {formatCurrencyAmount(b.totalPrice ?? 0, { code: b.currency || "USD", decimals: b.currencyDecimals ?? 2 })}
                        </p>
                        <p className="text-[10px] uppercase text-ink-muted">
                          {b.currency || "USD"}
                        </p>
                      </td>

                      {/* 5. Status */}
                      <td className="py-4 px-4 align-middle whitespace-nowrap">
                        <StatusBadge status={b.status || "pending"} />
                      </td>

                      {/* 6. Booked Date */}
                      <td className="py-4 px-4 align-middle text-xs text-ink-muted whitespace-nowrap">
                        {formatDateTime(b.createdAt)}
                      </td>

                      {/* 7. Actions: 3 dots */}
                      <td
                        className="py-4 pl-4 pr-6 align-middle text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div
                          className="relative inline-block text-left"
                          ref={activeMenuId === b.id ? menuRef : null}
                        >
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setActiveMenuId(activeMenuId === b.id ? null : b.id);
                            }}
                            title="Actions"
                            className={`grid h-8 w-8 place-items-center rounded-lg transition ${
                              activeMenuId === b.id
                                ? "bg-slate-100 text-ink shadow-inner"
                                : "text-ink-muted hover:bg-slate-100 hover:text-ink"
                            }`}
                          >
                            <Icon name="dotsVertical" className="h-4 w-4" />
                          </button>

                          {activeMenuId === b.id && (
                            <div
                              className="absolute right-0 top-full mt-1.5 w-44 rounded-xl border border-slate-100 bg-white p-1.5 shadow-xl ring-1 ring-slate-900/5 z-30"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  setActiveMenuId(null);
                                  setSelectedBooking(b);
                                }}
                                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-semibold text-ink hover:bg-slate-50 transition"
                              >
                                <Icon name="eye" className="h-4 w-4 text-brand-600" />
                                <span>View Details</span>
                              </button>

                              <button
                                type="button"
                                onClick={(e) => handleDownloadPdf(e, b.pnr || b.bookingReference)}
                                disabled={isPdfDownloading}
                                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-semibold text-ink hover:bg-slate-50 transition disabled:opacity-50"
                              >
                                <Icon name="download" className="h-4 w-4 text-emerald-600" />
                                <span>{isPdfDownloading ? "Downloading..." : "Download Ticket"}</span>
                              </button>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Booking Details Modal */}
      {selectedBooking && (
        <Modal
          open={Boolean(selectedBooking)}
          onClose={() => setSelectedBooking(null)}
          title={`Booking Details: ${selectedBooking.pnr || selectedBooking.bookingReference || ""}`}
          subtitle={`Customer: ${user?.email || "—"}`}
          maxWidth="max-w-2xl"
        >
          <div className="space-y-5 max-h-[75vh] overflow-y-auto pr-1">
            <div className="flex items-center justify-between rounded-xl bg-slate-50 p-4 border border-slate-100">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-ink-muted">
                  Total Paid
                </span>
                <p className="text-xl font-extrabold text-ink mt-0.5">
                  {formatCurrencyAmount(selectedBooking.totalPrice ?? 0, { code: selectedBooking.currency || "USD", decimals: selectedBooking.currencyDecimals ?? 2 })}
                </p>
              </div>
              <div className="text-right">
                <span className="text-[10px] font-bold uppercase tracking-wider text-ink-muted">
                  Status
                </span>
                <div className="mt-1">
                  <StatusBadge status={selectedBooking.status || "pending"} />
                </div>
              </div>
            </div>

            {/* Flight info */}
            <div className="rounded-xl border border-slate-100 bg-white p-4 shadow-sm">
              <h4 className="text-xs font-bold uppercase tracking-wider text-ink-muted mb-2">
                Flight Reservation
              </h4>
              <dl className="space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <dt className="text-ink-muted">PNR:</dt>
                  <dd className="font-mono font-bold text-brand-700">{selectedBooking.pnr || "—"}</dd>
                </div>
                {selectedBooking.flight?.airline && (
                  <div className="flex justify-between">
                    <dt className="text-ink-muted">Airline:</dt>
                    <dd className="font-semibold text-ink">{selectedBooking.flight.airline}</dd>
                  </div>
                )}
                {selectedBooking.transactionId && (
                  <div className="flex justify-between">
                    <dt className="text-ink-muted">Transaction ID:</dt>
                    <dd className="font-mono text-ink-soft">{selectedBooking.transactionId}</dd>
                  </div>
                )}
                <div className="flex justify-between">
                  <dt className="text-ink-muted">Date:</dt>
                  <dd className="font-medium text-ink">{formatDateTime(selectedBooking.createdAt)}</dd>
                </div>
              </dl>
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={() => setSelectedBooking(null)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-ink shadow-sm hover:bg-slate-50 transition"
              >
                Close
              </button>
              <button
                type="button"
                onClick={(e) => handleDownloadPdf(e, selectedBooking.pnr || selectedBooking.bookingReference)}
                disabled={downloadingId === (selectedBooking.pnr || selectedBooking.bookingReference)}
                className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-brand-700 transition disabled:opacity-50"
              >
                <Icon name="download" className="h-4 w-4" />
                <span>Download Ticket PDF</span>
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
