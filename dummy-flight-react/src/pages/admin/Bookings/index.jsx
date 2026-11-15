import { useEffect, useState, useCallback, useRef } from "react";
import Icon from "@components/admin/Icon";
import StatCard from "@components/admin/StatCard";
import StatusBadge from "@components/admin/StatusBadge";
import Modal from "@components/admin/Modal";
import useDebounce from "@hooks/useDebounce";
import useOnClickOutside from "@hooks/useOnClickOutside";
import { flightDate, flightTime } from "@utils/format";
import {
  getAdminBookings,
  getAdminBookingById,
  updateAdminBookingStatus,
  deleteAdminBooking,
  downloadAdminTicketPdf,
} from "@services/adminBookings";
import { formatCurrencyAmount } from "@context/CurrencyContext";

export default function Bookings() {
  const [bookings, setBookings] = useState([]);
  const [stats, setStats] = useState({
    totalBookings: 0,
    paidCount: 0,
    pendingCount: 0,
    cancelledCount: 0,
    totalRevenue: 0,
  });
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 15,
    pages: 1,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");

  // Filters & Search
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 350);
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortBy, setSortBy] = useState("newest");
  const [page, setPage] = useState(1);

  // Modals & Details
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [deleteConfirmBooking, setDeleteConfirmBooking] = useState(null);
  const [actionBusyId, setActionBusyId] = useState("");
  const [downloadingId, setDownloadingId] = useState("");
  const [copiedKey, setCopiedKey] = useState("");

  // 3-dots action menu dropdown
  const [activeMenuId, setActiveMenuId] = useState(null);
  const menuRef = useRef(null);
  useOnClickOutside(menuRef, () => setActiveMenuId(null));

  // Load Bookings Data
  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await getAdminBookings({
        page,
        limit: 15,
        search: debouncedSearch,
        status: statusFilter,
        sort: sortBy,
      });

      if (res?.data) {
        setBookings(res.data.bookings || []);
        if (res.data.stats) setStats(res.data.stats);
        if (res.data.pagination) setPagination(res.data.pagination);
      }
    } catch (err) {
      console.error("Admin bookings load error:", err);
      setError(err?.message || "Failed to load bookings");
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, statusFilter, sortBy]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  // Reset to page 1 on filter or search change
  const handleFilterChange = (newStatus) => {
    setStatusFilter(newStatus);
    setPage(1);
    setActiveMenuId(null);
  };

  const handleSearchChange = (e) => {
    setSearch(e.target.value);
    setPage(1);
    setActiveMenuId(null);
  };

  const handleSortChange = (e) => {
    setSortBy(e.target.value);
    setPage(1);
    setActiveMenuId(null);
  };

  // Status Change Handler (used inside modal)
  const handleStatusChange = async (bookingId, newStatus) => {
    setActionBusyId(bookingId);
    setFeedback("");
    try {
      const res = await updateAdminBookingStatus(bookingId, newStatus);
      if (res?.success) {
        setFeedback(`Booking status changed to "${newStatus}"`);
        setBookings((prev) =>
          prev.map((b) => (b.id === bookingId ? { ...b, status: newStatus } : b))
        );
        if (selectedBooking && selectedBooking.id === bookingId) {
          setSelectedBooking((prev) => ({ ...prev, status: newStatus }));
        }
        loadBookings();
      }
    } catch (err) {
      setError(err?.message || "Failed to update booking status");
    } finally {
      setActionBusyId("");
      setTimeout(() => setFeedback(""), 4000);
    }
  };

  // Delete Booking Handler
  const handleDeleteBooking = async () => {
    if (!deleteConfirmBooking) return;
    setActionBusyId(deleteConfirmBooking.id);
    setFeedback("");
    try {
      await deleteAdminBooking(deleteConfirmBooking.id);
      setFeedback(`Booking ${deleteConfirmBooking.pnr || "record"} deleted.`);
      setDeleteConfirmBooking(null);
      if (selectedBooking?.id === deleteConfirmBooking.id) {
        setSelectedBooking(null);
      }
      loadBookings();
    } catch (err) {
      setError(err?.message || "Failed to delete booking");
    } finally {
      setActionBusyId("");
      setTimeout(() => setFeedback(""), 4000);
    }
  };

  // Open Details Modal
  const handleViewDetails = async (booking) => {
    setActiveMenuId(null);
    setSelectedBooking(booking);
    setDetailsLoading(true);
    try {
      const res = await getAdminBookingById(booking.id || booking.pnr);
      if (res?.data) {
        setSelectedBooking(res.data);
      }
    } catch (err) {
      console.warn("Could not fetch full booking details, showing row data:", err);
    } finally {
      setDetailsLoading(false);
    }
  };

  // Download Ticket PDF
  const handleDownloadPdf = async (e, identifier) => {
    e?.stopPropagation();
    setActiveMenuId(null);
    setDownloadingId(identifier);
    try {
      await downloadAdminTicketPdf(identifier);
    } catch (err) {
      setError("Failed to download PDF ticket. " + (err?.message || ""));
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

  // Format Helpers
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

  // Extract proper route info from nested flight model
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

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-extrabold text-ink sm:text-2xl">Flight Bookings</h1>
          <p className="mt-1 text-sm text-ink-muted">
            Track, inspect, and update live flight reservations and ticket issuance.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadBookings}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-ink shadow-sm transition hover:bg-slate-50 disabled:opacity-50"
          >
            <Icon name="refresh" className={`h-4 w-4 ${loading ? "animate-spin text-brand-600" : "text-ink-soft"}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Alert / Feedback messages */}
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

      {error && (
        <div className="flex items-center justify-between gap-2 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-200">
          <div className="flex items-center gap-2">
            <Icon name="close" className="h-4 w-4 text-red-500" />
            <span>{error}</span>
          </div>
          <button type="button" onClick={() => setError("")} className="text-red-600 hover:text-red-800">
            <Icon name="close" className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* KPI Stats Grid */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Bookings"
          value={stats.totalBookings ?? 0}
          icon="ticket"
          hint="All recorded flight tickets"
        />
        <StatCard
          label="Confirmed & Paid"
          value={stats.paidCount ?? 0}
          icon="check"
          hint="Issued reservations"
        />
        <StatCard
          label="Abandoned"
          value={stats.pendingCount ?? 0}
          icon="card"
          hint="Unpaid / abandoned checkouts"
        />
        <StatCard
          label="Total Revenue"
          value={formatCurrencyAmount(stats.totalRevenue || 0, { code: "USD", decimals: 2 })}
          icon="coins"
          hint="From paid reservations"
        />
      </div>

      {/* Filter and Search Bar */}
      <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm space-y-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          {/* Status Tabs */}
          <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-100 pb-2 md:border-b-0 md:pb-0">
            {[
              { id: "all", label: "All Bookings", count: stats.totalBookings },
              { id: "paid", label: "Paid", count: stats.paidCount },
              { id: "pending", label: "Abandoned", count: stats.pendingCount },
              { id: "cancelled", label: "Cancelled", count: stats.cancelledCount },
            ].map((tab) => {
              const active = statusFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleFilterChange(tab.id)}
                  className={`inline-flex items-center gap-2 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? "bg-brand-600 text-white shadow-sm"
                      : "bg-slate-100 text-ink-soft hover:bg-slate-200/70 hover:text-ink"
                  }`}
                >
                  <span>{tab.label}</span>
                  {tab.count !== undefined && (
                    <span
                      className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold ${
                        active ? "bg-white/20 text-white" : "bg-white text-ink-muted"
                      }`}
                    >
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Right controls: Search & Sort */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            {/* Search Input */}
            <div className="relative min-w-[220px]">
              <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-ink-muted">
                <Icon name="search" className="h-4 w-4" />
              </span>
              <input
                type="text"
                value={search}
                onChange={handleSearchChange}
                placeholder="Search PNR, Email..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2 pl-9 pr-8 text-xs font-medium text-ink placeholder-ink-muted transition focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-1 focus:ring-brand-500"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="absolute inset-y-0 right-0 flex items-center pr-2.5 text-ink-muted hover:text-ink"
                >
                  <Icon name="close" className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {/* Sort Dropdown */}
            <select
              value={sortBy}
              onChange={handleSortChange}
              className="rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-xs font-medium text-ink transition focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-1 focus:ring-brand-500"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="amount_desc">Highest Price</option>
              <option value="amount_asc">Lowest Price</option>
            </select>
          </div>
        </div>
      </div>

      {/* Bookings Table Card */}
      <div className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
        {loading ? (
          <div className="grid min-h-[300px] place-items-center">
            <div className="flex flex-col items-center gap-2">
              <span className="h-8 w-8 animate-spin rounded-full border-2 border-brand-200 border-t-brand-600" />
              <p className="text-xs font-medium text-ink-muted">Loading bookings...</p>
            </div>
          </div>
        ) : bookings.length === 0 ? (
          <div className="grid min-h-[320px] place-items-center p-8 text-center">
            <div className="max-w-sm">
              <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-slate-100 text-ink-soft">
                <Icon name="ticket" className="h-6 w-6" />
              </span>
              <h3 className="mt-3 text-base font-bold text-ink">No bookings found</h3>
              <p className="mt-1 text-xs text-ink-muted">
                {search || statusFilter !== "all"
                  ? "Try clearing your search query or switching status filters."
                  : "Customer bookings will appear here immediately once reservations are created."}
              </p>
              {(search || statusFilter !== "all") && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setStatusFilter("all");
                  }}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-brand-50 px-3.5 py-1.5 text-xs font-semibold text-brand-700 hover:bg-brand-100 transition"
                >
                  Clear filters
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto min-h-[360px]">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/60 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  <th className="py-3.5 pl-6 pr-4">PNR</th>
                  <th className="py-3.5 px-4">Customer</th>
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
                  const pnr = b.pnr || "—";
                  const isPdfDownloading = downloadingId === (b.pnr || b.bookingReference);
                  const routeInfo = getRouteInfo(b.flight);

                  return (
                    <tr
                      key={b.id}
                      className="group transition hover:bg-slate-50/80 cursor-pointer"
                      onClick={() => handleViewDetails(b)}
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

                      {/* 2. Customer: Email only, no guest tag */}
                      <td className="py-4 px-4 align-middle">
                        <div className="flex items-center gap-2.5 max-w-[220px]">
                          <span className="text-xs font-semibold text-ink truncate" title={b.email}>
                            {b.email || "No email"}
                          </span>
                        </div>
                      </td>

                      {/* 3. Flight & Route: Proper codes, airline, date */}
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

                      {/* 4. Travellers */}
                      <td className="py-4 px-4 align-middle whitespace-nowrap">
                        <p className="text-xs font-semibold text-ink">
                          {b.passengerCount || b.passengers?.length || 1} Pax
                        </p>
                        {Array.isArray(b.passengers) && b.passengers.length > 0 && (
                          <p
                            className="text-[11px] text-ink-muted truncate max-w-[140px]"
                            title={`${b.passengers[0].firstName} ${b.passengers[0].lastName}`}
                          >
                            {b.passengers[0].firstName} {b.passengers[0].lastName}
                            {b.passengers.length > 1 ? ` +${b.passengers.length - 1}` : ""}
                          </p>
                        )}
                      </td>

                      {/* 5. Amount */}
                      <td className="py-4 px-4 align-middle whitespace-nowrap">
                        <p className="text-xs font-bold text-ink">
                          {formatCurrencyAmount(b.totalPrice ?? 0, { code: b.currency || "USD", decimals: b.currencyDecimals ?? 2 })}
                        </p>
                        <p className="text-[10px] uppercase text-ink-muted">
                          {b.currency || "USD"}
                        </p>
                      </td>

                      {/* 6. Status: badge only, no edit dropdown */}
                      <td className="py-4 px-4 align-middle whitespace-nowrap">
                        <StatusBadge status={b.status || "pending"} />
                      </td>

                      {/* 7. Booked Date */}
                      <td className="py-4 px-4 align-middle text-xs text-ink-muted whitespace-nowrap">
                        {formatDateTime(b.createdAt)}
                      </td>

                      {/* 8. Actions: 3 dots menu dropdown */}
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
                                : "text-black hover:bg-slate-100 hover:text-ink"
                            }`}
                          >
                            <Icon name="dotsVertical" className="h-4 w-4" />
                          </button>

                          {/* Dropdown Menu */}
                          {activeMenuId === b.id && (
                            <div
                              className="absolute right-0 top-full mt-1.5 w-44 rounded-xl border border-slate-100 bg-white p-1.5 shadow-xl ring-1 ring-slate-900/5 z-30"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  setActiveMenuId(null);
                                  handleViewDetails(b);
                                }}
                                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-semibold text-ink hover:bg-slate-50 transition"
                              >
                                <Icon name="eye" className="h-4 w-4 text-brand-600" />
                                <span>View Details</span>
                              </button>

                              <button
                                type="button"
                                onClick={(e) => {
                                  setActiveMenuId(null);
                                  handleDownloadPdf(e, b.pnr || b.bookingReference);
                                }}
                                disabled={isPdfDownloading}
                                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-semibold text-ink hover:bg-slate-50 transition disabled:opacity-50"
                              >
                                <Icon name="download" className="h-4 w-4 text-emerald-600" />
                                <span>{isPdfDownloading ? "Downloading..." : "Download PDF"}</span>
                              </button>

                              <div className="my-1 border-t border-slate-100" />

                              <button
                                type="button"
                                onClick={() => {
                                  setActiveMenuId(null);
                                  setDeleteConfirmBooking(b);
                                }}
                                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 transition"
                              >
                                <Icon name="trash" className="h-4 w-4 text-red-500" />
                                <span>Delete Booking</span>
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

        {/* Pagination Bar */}
        {pagination.pages > 1 && (
          <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/50 px-6 py-3 text-xs text-ink-muted">
            <div>
              Showing{" "}
              <span className="font-semibold text-ink">
                {(pagination.page - 1) * pagination.limit + 1}
              </span>{" "}
              to{" "}
              <span className="font-semibold text-ink">
                {Math.min(pagination.page * pagination.limit, pagination.total)}
              </span>{" "}
              of <span className="font-semibold text-ink">{pagination.total}</span> bookings
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={pagination.page <= 1 || loading}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-semibold text-ink shadow-sm transition hover:bg-slate-50 disabled:opacity-40"
              >
                Previous
              </button>
              <span className="px-2 font-medium">
                Page {pagination.page} of {pagination.pages}
              </span>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(pagination.pages, p + 1))}
                disabled={pagination.page >= pagination.pages || loading}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-semibold text-ink shadow-sm transition hover:bg-slate-50 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Booking Details Modal */}
      {selectedBooking && (
        <Modal
          open={Boolean(selectedBooking)}
          onClose={() => setSelectedBooking(null)}
          title={`Booking Details: ${selectedBooking.pnr || "Flight Ticket"}`}
          subtitle={`Reference: ${selectedBooking.bookingReference || "—"}`}
          maxWidth="max-w-3xl"
        >
          {detailsLoading ? (
            <div className="grid min-h-[220px] place-items-center">
              <span className="h-7 w-7 animate-spin rounded-full border-2 border-brand-200 border-t-brand-600" />
            </div>
          ) : (
            <div className="space-y-6 max-h-[75vh] overflow-y-auto pr-1">
              {/* Header Status & Status Update Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 p-4 border border-slate-100">
                <div className="flex items-center gap-3">
                  <span className="text-xs font-semibold text-ink-muted">Current Status:</span>
                  <StatusBadge status={selectedBooking.status || "pending"} />
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-ink-muted">Update to:</span>
                  {["paid", "pending", "cancelled"].map((st) => (
                    <button
                      key={st}
                      type="button"
                      disabled={selectedBooking.status === st || actionBusyId === selectedBooking.id}
                      onClick={() => handleStatusChange(selectedBooking.id, st)}
                      className={`rounded-lg px-2.5 py-1 text-xs font-semibold capitalize transition ${
                        selectedBooking.status === st
                          ? "bg-slate-200 text-ink-muted cursor-not-allowed"
                          : "border border-slate-200 bg-white text-ink hover:border-brand-500 hover:text-brand-600"
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              {/* Information Cards Grid */}
              <div className="grid gap-4 md:grid-cols-2">
                {/* Financial / Payment */}
                <div className="rounded-xl border border-slate-100 bg-white p-4 shadow-sm">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-ink-muted mb-3">
                    Payment & Invoice
                  </h4>
                  <dl className="space-y-2 text-xs">
                    <div className="flex justify-between">
                      <dt className="text-ink-muted">Total Amount:</dt>
                      <dd className="font-mono font-bold text-ink">
                        {formatCurrencyAmount(selectedBooking.totalPrice ?? 0, { code: selectedBooking.currency || "USD", decimals: selectedBooking.currencyDecimals ?? 2 })}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-ink-muted">Payment Method:</dt>
                      <dd className="font-medium text-ink capitalize">
                        {selectedBooking.paymentMethod || "Stripe Checkout"}
                      </dd>
                    </div>
                    {selectedBooking.transactionId && (
                      <div className="flex justify-between items-center">
                        <dt className="text-ink-muted">Transaction ID:</dt>
                        <dd className="flex items-center gap-1 font-mono text-[11px] text-ink-soft">
                          <span className="truncate max-w-[160px]" title={selectedBooking.transactionId}>
                            {selectedBooking.transactionId}
                          </span>
                          <button
                            type="button"
                            onClick={() => copyToClipboard(selectedBooking.transactionId, "tx")}
                            className="text-ink-muted hover:text-ink"
                          >
                            <Icon name="copy" className="h-3 w-3" />
                          </button>
                          {copiedKey === "tx" && (
                            <span className="text-[10px] text-green-600 font-bold">Copied</span>
                          )}
                        </dd>
                      </div>
                    )}
                    {selectedBooking.paidAt && (
                      <div className="flex justify-between">
                        <dt className="text-ink-muted">Paid At:</dt>
                        <dd className="font-medium text-ink">
                          {formatDateTime(selectedBooking.paidAt)}
                        </dd>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <dt className="text-ink-muted">Created At:</dt>
                      <dd className="font-medium text-ink">
                        {formatDateTime(selectedBooking.createdAt)}
                      </dd>
                    </div>
                  </dl>
                </div>

                {/* Customer Account Details */}
                <div className="rounded-xl border border-slate-100 bg-white p-4 shadow-sm">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-ink-muted mb-3">
                    Customer Account
                  </h4>
                  <dl className="space-y-2 text-xs">
                    <div className="flex justify-between items-center">
                      <dt className="text-ink-muted">Email:</dt>
                      <dd className="font-semibold text-ink flex items-center gap-1">
                        <span>{selectedBooking.email || selectedBooking.contactEmail || "—"}</span>
                        <button
                          type="button"
                          onClick={() => copyToClipboard(selectedBooking.email || selectedBooking.contactEmail, "email")}
                          className="text-ink-muted hover:text-ink"
                        >
                          <Icon name="copy" className="h-3 w-3" />
                        </button>
                        {copiedKey === "email" && (
                          <span className="text-[10px] text-green-600 font-bold">Copied</span>
                        )}
                      </dd>
                    </div>
                    {selectedBooking.user && (
                      <div className="flex justify-between">
                        <dt className="text-ink-muted">User ID:</dt>
                        <dd className="font-mono text-[11px] text-ink-muted">
                          {selectedBooking.user._id || selectedBooking.user.id || selectedBooking.userId || "—"}
                        </dd>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <dt className="text-ink-muted">Passenger Count:</dt>
                      <dd className="font-semibold text-ink">
                        {selectedBooking.passengerCount || selectedBooking.passengers?.length || 1}
                      </dd>
                    </div>
                  </dl>
                </div>
              </div>

              {/* Flight Itinerary */}
              <div className="rounded-xl border border-slate-100 bg-white p-4 shadow-sm">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-ink-muted">
                    Flight Itinerary
                  </h4>
                  <span className="text-xs font-semibold text-brand-600">
                    {selectedBooking.flight?.airline || "Flight"}{" "}
                    {selectedBooking.flight?.airlineCode ? `(${selectedBooking.flight.airlineCode})` : ""}
                  </span>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 rounded-lg bg-slate-50/70 p-3.5 border border-slate-100">
                  {/* Departure */}
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-ink-muted">
                      Departure
                    </span>
                    <p className="text-base font-extrabold text-ink mt-0.5">
                      {selectedBooking.flight?.departure?.code ||
                        selectedBooking.flight?.departure?.airportCode ||
                        selectedBooking.flight?.origin ||
                        "—"}
                    </p>
                    <p className="text-xs text-ink-soft">
                      {selectedBooking.flight?.departure?.name || selectedBooking.flight?.departure?.city || ""}
                    </p>
                    <p className="text-xs font-semibold text-ink mt-1">
                      {selectedBooking.flight?.departure?.time ? (
                        <>
                          {flightDate(selectedBooking.flight.departure.time)} @{" "}
                          {flightTime(selectedBooking.flight.departure.time)}
                        </>
                      ) : (
                        selectedBooking.flight?.departure?.date || "—"
                      )}
                    </p>
                    {selectedBooking.flight?.departure?.terminal && (
                      <p className="text-[11px] text-ink-muted">
                        Terminal: {selectedBooking.flight.departure.terminal}
                      </p>
                    )}
                  </div>

                  {/* Arrival */}
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-ink-muted">
                      Arrival
                    </span>
                    <p className="text-base font-extrabold text-ink mt-0.5">
                      {selectedBooking.flight?.arrival?.code ||
                        selectedBooking.flight?.arrival?.airportCode ||
                        selectedBooking.flight?.destination ||
                        "—"}
                    </p>
                    <p className="text-xs text-ink-soft">
                      {selectedBooking.flight?.arrival?.name || selectedBooking.flight?.arrival?.city || ""}
                    </p>
                    <p className="text-xs font-semibold text-ink mt-1">
                      {selectedBooking.flight?.arrival?.time ? (
                        <>
                          {flightDate(selectedBooking.flight.arrival.time)} @{" "}
                          {flightTime(selectedBooking.flight.arrival.time)}
                        </>
                      ) : (
                        selectedBooking.flight?.arrival?.date || "—"
                      )}
                    </p>
                    {selectedBooking.flight?.arrival?.terminal && (
                      <p className="text-[11px] text-ink-muted">
                        Terminal: {selectedBooking.flight.arrival.terminal}
                      </p>
                    )}
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-ink-muted">
                  {(selectedBooking.flight?.flightNumber || selectedBooking.flight?.legs?.[0]?.flightNumber) && (
                    <span>
                      Flight #:{" "}
                      <b className="text-ink">
                        {selectedBooking.flight?.flightNumber || selectedBooking.flight?.legs?.[0]?.flightNumber}
                      </b>
                    </span>
                  )}
                  {selectedBooking.flight?.cabinClass && (
                    <span>
                      Class: <b className="text-ink capitalize">{selectedBooking.flight.cabinClass}</b>
                    </span>
                  )}
                  {selectedBooking.flight?.durationMinutes ? (
                    <span>
                      Duration: <b className="text-ink">{Math.floor(selectedBooking.flight.durationMinutes / 60)}h {selectedBooking.flight.durationMinutes % 60}m</b>
                    </span>
                  ) : null}
                  <span>
                    Stops:{" "}
                    <b className="text-ink">
                      {selectedBooking.flight?.stops === 0 ? "Non-stop" : `${selectedBooking.flight?.stops || 0} stop(s)`}
                    </b>
                  </span>
                </div>
              </div>

              {/* Passengers Manifest */}
              <div className="rounded-xl border border-slate-100 bg-white p-4 shadow-sm">
                <h4 className="text-xs font-bold uppercase tracking-wider text-ink-muted mb-3">
                  Passenger Manifest ({selectedBooking.passengers?.length || 0})
                </h4>
                {Array.isArray(selectedBooking.passengers) && selectedBooking.passengers.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-100 text-[10px] uppercase text-ink-muted font-semibold">
                          <th className="pb-2">Passenger Name</th>
                          <th className="pb-2">Type</th>
                          <th className="pb-2">Gender</th>
                          <th className="pb-2">Date of Birth</th>
                          <th className="pb-2">Passport / ID</th>
                          <th className="pb-2">Nationality</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-50">
                        {selectedBooking.passengers.map((p, idx) => (
                          <tr key={idx} className="hover:bg-slate-50/50">
                            <td className="py-2.5 font-bold text-ink">
                              {p.title ? `${p.title}. ` : ""}{p.firstName} {p.lastName}
                            </td>
                            <td className="py-2.5 capitalize text-ink-soft">
                              {p.passengerType || "Adult"}
                            </td>
                            <td className="py-2.5 capitalize text-ink-soft">
                              {p.gender || "—"}
                            </td>
                            <td className="py-2.5 text-ink-soft">
                              {p.dateOfBirth || "—"}
                            </td>
                            <td className="py-2.5 font-mono text-[11px] text-ink-soft">
                              {p.passportNumber || "—"}
                            </td>
                            <td className="py-2.5 uppercase text-ink-soft">
                              {p.nationality || "—"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="text-xs text-ink-muted italic">No passenger details recorded.</p>
                )}
              </div>

              {/* Modal Footer Actions */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setSelectedBooking(null)}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-ink shadow-sm hover:bg-slate-50 transition"
                >
                  Close
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={(e) =>
                      handleDownloadPdf(e, selectedBooking.pnr || selectedBooking.bookingReference)
                    }
                    disabled={downloadingId === (selectedBooking.pnr || selectedBooking.bookingReference)}
                    className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-brand-700 disabled:opacity-50"
                  >
                    <Icon
                      name="download"
                      className={`h-4 w-4 ${
                        downloadingId === (selectedBooking.pnr || selectedBooking.bookingReference)
                          ? "animate-bounce"
                          : ""
                      }`}
                    />
                    <span>
                      {downloadingId === (selectedBooking.pnr || selectedBooking.bookingReference)
                        ? "Generating Ticket PDF..."
                        : "Download PDF Ticket"}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </Modal>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirmBooking && (
        <Modal
          open={Boolean(deleteConfirmBooking)}
          onClose={() => setDeleteConfirmBooking(null)}
          title="Delete Booking Record"
          maxWidth="max-w-md"
        >
          <div className="space-y-4">
            <p className="text-sm text-ink-soft">
              Are you sure you want to permanently delete booking{" "}
              <b className="font-mono text-ink">
                {deleteConfirmBooking.pnr || deleteConfirmBooking.bookingReference}
              </b>
              ?
            </p>
            <p className="text-xs text-red-600 bg-red-50 p-2.5 rounded-lg border border-red-100">
              Warning: This action cannot be undone. The booking record will be removed from database.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteConfirmBooking(null)}
                className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-ink shadow-sm hover:bg-slate-50 transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteBooking}
                disabled={actionBusyId === deleteConfirmBooking.id}
                className="rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-red-700 transition disabled:opacity-50"
              >
                {actionBusyId === deleteConfirmBooking.id ? "Deleting..." : "Delete Permanently"}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
