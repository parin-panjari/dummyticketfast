import { useEffect, useState, useCallback, useRef } from "react";
import Icon from "@components/admin/Icon";
import StatCard from "@components/admin/StatCard";
import StatusBadge from "@components/admin/StatusBadge";
import Modal from "@components/admin/Modal";
import useDebounce from "@hooks/useDebounce";
import useOnClickOutside from "@hooks/useOnClickOutside";
import { getAdminPayments, getAdminPaymentById } from "@services/adminPayments";
import { downloadAdminTicketPdf } from "@services/adminBookings";
import { formatCurrencyAmount } from "@context/CurrencyContext";

export default function Payments() {
  const [payments, setPayments] = useState([]);
  const [stats, setStats] = useState({
    totalTransactions: 0,
    successfulCount: 0,
    totalRevenue: 0,
    avgOrderValue: 0,
  });
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 15,
    pages: 1,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [downloadingId, setDownloadingId] = useState("");
  const [copiedKey, setCopiedKey] = useState("");

  // Filters & Search
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 350);
  const [sortBy, setSortBy] = useState("newest");
  const [page, setPage] = useState(1);

  // Modal
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);

  // 3-dots menu
  const [activeMenuId, setActiveMenuId] = useState(null);
  const menuRef = useRef(null);
  useOnClickOutside(menuRef, () => setActiveMenuId(null));

  // Load Payments Data (Strictly successful payments)
  const loadPayments = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await getAdminPayments({
        page,
        limit: 15,
        search: debouncedSearch,
        sort: sortBy,
      });

      if (res?.data) {
        setPayments(res.data.payments || []);
        if (res.data.stats) setStats(res.data.stats);
        if (res.data.pagination) setPagination(res.data.pagination);
      }
    } catch (err) {
      console.error("Admin payments load error:", err);
      setError(err?.message || "Failed to load payment transactions");
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, sortBy]);

  useEffect(() => {
    loadPayments();
  }, [loadPayments]);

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

  // Open details
  const handleViewDetails = async (payment) => {
    setActiveMenuId(null);
    setSelectedPayment(payment);
    setDetailsLoading(true);
    try {
      const res = await getAdminPaymentById(payment.id || payment.transactionId);
      if (res?.data) {
        setSelectedPayment(res.data);
      }
    } catch (err) {
      console.warn("Could not fetch full payment details:", err);
    } finally {
      setDetailsLoading(false);
    }
  };

  // Download PDF
  const handleDownloadPdf = async (e, pnr) => {
    e?.stopPropagation();
    setActiveMenuId(null);
    if (!pnr) return;
    setDownloadingId(pnr);
    try {
      await downloadAdminTicketPdf(pnr);
    } catch (err) {
      setError("Failed to download PDF ticket: " + (err?.message || ""));
    } finally {
      setDownloadingId("");
    }
  };

  // Copy helper
  const copyToClipboard = (text, key) => {
    if (!text || text === "—") return;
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

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-extrabold text-ink sm:text-2xl">Payment Transactions</h1>
          <p className="mt-1 text-sm text-ink-muted">
            Successful flight reservation payments from connected gateways.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadPayments}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-ink shadow-sm transition hover:bg-slate-50 disabled:opacity-50"
          >
            <Icon name="refresh" className={`h-4 w-4 ${loading ? "animate-spin text-brand-600" : "text-ink-soft"}`} />
            Refresh
          </button>
        </div>
      </div>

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

      {/* KPI Stats */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Settled Revenue"
          value={(stats.revenueByCurrency || []).map((row) => formatCurrencyAmount(row.totalRevenue, { code: row.currency, decimals: 2 })).join(" · ") || "—"}
          icon="coins"
          hint="Gross paid volume"
        />
        <StatCard
          label="Successful Charges"
          value={stats.successfulCount ?? 0}
          icon="check"
          hint="Completed bookings"
        />
        <StatCard
          label="Revenue currencies"
          value={(stats.revenueByCurrency || []).map((row) => row.currency).join(", ") || "—"}
          icon="ticket"
          hint="Per successful booking"
        />
        <StatCard
          label="Payment Gateway"
          value="Stripe + Razorpay"
          icon="card"
          hint="Online Card Processing"
        />
      </div>

      {/* Filter and Search Bar */}
      <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative min-w-[280px]">
            <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-ink-muted">
              <Icon name="search" className="h-4 w-4" />
            </span>
            <input
              type="text"
              value={search}
              onChange={handleSearchChange}
              placeholder="Search Transaction ID, PNR, email..."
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

          <div className="flex items-center gap-2">
            <span className="text-xs text-ink-muted">Sort by:</span>
            <select
              value={sortBy}
              onChange={handleSortChange}
              className="rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-xs font-medium text-ink transition focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-1 focus:ring-brand-500"
            >
              <option value="newest">Most Recent First</option>
              <option value="oldest">Oldest First</option>
              <option value="amount_desc">Highest Amount</option>
              <option value="amount_asc">Lowest Amount</option>
            </select>
          </div>
        </div>
      </div>

      {/* Payments Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
        {loading ? (
          <div className="grid min-h-[280px] place-items-center">
            <div className="flex flex-col items-center gap-2">
              <span className="h-8 w-8 animate-spin rounded-full border-2 border-brand-200 border-t-brand-600" />
              <p className="text-xs font-medium text-ink-muted">Loading payments...</p>
            </div>
          </div>
        ) : payments.length === 0 ? (
          <div className="grid min-h-[300px] place-items-center p-8 text-center">
            <div className="max-w-sm">
              <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-slate-100 text-ink-soft">
                <Icon name="card" className="h-6 w-6" />
              </span>
              <h3 className="mt-3 text-base font-bold text-ink">No successful payments found</h3>
              <p className="mt-1 text-xs text-ink-muted">
                {search
                  ? "Try clearing your search query."
                  : "Payments will appear here once bookings are paid and confirmed."}
              </p>
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-brand-50 px-3.5 py-1.5 text-xs font-semibold text-brand-700 hover:bg-brand-100 transition"
                >
                  Clear search
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/60 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  <th className="py-3.5 pl-6 pr-4">Transaction ID</th>
                  <th className="py-3.5 px-4">PNR</th>
                  <th className="py-3.5 px-4">Customer Email</th>
                  <th className="py-3.5 px-4">Amount</th>
                  <th className="py-3.5 px-4">Method</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Paid Date</th>
                  <th className="py-3.5 pl-4 pr-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payments.map((p) => {
                  return (
                    <tr
                      key={p.id}
                      className="group transition hover:bg-slate-50/80 cursor-pointer"
                      onClick={() => handleViewDetails(p)}
                    >
                      {/* Transaction ID */}
                      <td className="py-4 pl-6 pr-4 align-middle whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-semibold text-ink bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                            {p.transactionId && p.transactionId.length > 20
                              ? `${p.transactionId.slice(0, 16)}...`
                              : p.transactionId}
                          </span>
                          <button
                            type="button"
                            title="Copy Transaction ID"
                            onClick={(e) => {
                              e.stopPropagation();
                              copyToClipboard(p.transactionId, `tx_${p.id}`);
                            }}
                            className="text-ink-muted hover:text-ink transition p-0.5"
                          >
                            <Icon name="copy" className="h-3 w-3" />
                          </button>
                          {copiedKey === `tx_${p.id}` && (
                            <span className="text-[10px] text-green-600 font-semibold">Copied!</span>
                          )}
                        </div>
                      </td>

                      {/* PNR */}
                      <td className="py-4 px-4 align-middle whitespace-nowrap">
                        <span className="text-xs font-medium">
                          {p.pnr || "—"}
                        </span>
                      </td>

                      {/* Customer Email */}
                      <td className="py-4 px-4 align-middle whitespace-nowrap">
                        <span className="text-xs font-medium text-ink" title={p.customerEmail}>
                          {p.customerEmail || "No email"}
                        </span>
                      </td>

                      {/* Amount */}
                      <td className="py-4 px-4 align-middle whitespace-nowrap">
                        <p className="text-xs font-bold text-ink">
                          {formatCurrencyAmount(p.amount ?? 0, { code: p.currency || "USD", decimals: 2 })}
                        </p>
                        <p className="text-[10px] uppercase text-ink-muted">
                          {p.currency || "USD"}
                        </p>
                      </td>

                      {/* Method */}
                      <td className="py-4 px-4 align-middle whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-ink capitalize">
                          <Icon name="card" className="h-3 w-3 text-brand-600" />
                          {p.paymentProvider || p.paymentMethod || "stripe"}
                        </span>
                      </td>

                      {/* Status */}
                      <td className="py-4 px-4 align-middle whitespace-nowrap">
                        <StatusBadge status="paid" />
                      </td>

                      {/* Paid Date */}
                      <td className="py-4 px-4 align-middle text-xs text-ink-muted whitespace-nowrap">
                        {formatDateTime(p.paidAt || p.createdAt)}
                      </td>

                      {/* Actions: 3 dots */}
                      <td
                        className="py-4 pl-4 pr-6 align-middle text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div
                          className="relative inline-block text-left"
                          ref={activeMenuId === p.id ? menuRef : null}
                        >
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setActiveMenuId(activeMenuId === p.id ? null : p.id);
                            }}
                            title="Actions"
                            className={`grid h-8 w-8 place-items-center rounded-lg transition ${
                              activeMenuId === p.id
                                ? "bg-slate-100 text-ink shadow-inner"
                                : "text-ink-muted hover:bg-slate-100 hover:text-ink"
                            }`}
                          >
                            <Icon name="dotsVertical" className="h-4 w-4" />
                          </button>

                          {activeMenuId === p.id && (
                            <div
                              className="absolute right-0 top-full mt-1.5 w-44 rounded-xl border border-slate-100 bg-white p-1.5 shadow-xl ring-1 ring-slate-900/5 z-30"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  setActiveMenuId(null);
                                  handleViewDetails(p);
                                }}
                                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-semibold text-ink hover:bg-slate-50 transition"
                              >
                                <Icon name="eye" className="h-4 w-4 text-brand-600" />
                                <span>View Details</span>
                              </button>

                              {p.pnr && (
                                <button
                                  type="button"
                                  onClick={(e) => handleDownloadPdf(e, p.pnr)}
                                  disabled={downloadingId === p.pnr}
                                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-semibold text-ink hover:bg-slate-50 transition disabled:opacity-50"
                                >
                                  <Icon name="download" className="h-4 w-4 text-emerald-600" />
                                  <span>{downloadingId === p.pnr ? "Downloading..." : "Download Ticket"}</span>
                                </button>
                              )}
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
              of <span className="font-semibold text-ink">{pagination.total}</span> payments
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

      {/* Payment Details Modal */}
      {selectedPayment && (
        <Modal
          open={Boolean(selectedPayment)}
          onClose={() => setSelectedPayment(null)}
          title="Payment Transaction Details"
          subtitle={`PNR: ${selectedPayment.pnr || "—"}`}
          maxWidth="max-w-2xl"
        >
          {detailsLoading ? (
            <div className="grid min-h-[200px] place-items-center">
              <span className="h-7 w-7 animate-spin rounded-full border-2 border-brand-200 border-t-brand-600" />
            </div>
          ) : (
            <div className="space-y-6 max-h-[75vh] overflow-y-auto pr-1">
              <div className="flex items-center justify-between rounded-xl bg-slate-50 p-4 border border-slate-100">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-ink-muted">
                    Total Settled Amount
                  </span>
                  <p className="text-xl font-extrabold text-ink mt-0.5">
                    {formatCurrencyAmount(selectedPayment.amount ?? selectedPayment.totalPrice ?? 0, { code: selectedPayment.currency || "USD", decimals: 2 })}{" "}
                    <span className="text-xs font-semibold text-ink-muted">
                      {selectedPayment.currency || "USD"}
                    </span>
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-ink-muted">
                    Payment Status
                  </span>
                  <div className="mt-1">
                    <StatusBadge status="paid" />
                  </div>
                </div>
              </div>

              {/* Transaction Specs */}
              <div className="rounded-xl border border-slate-100 bg-white p-4 shadow-sm">
                <h4 className="text-xs font-bold uppercase tracking-wider text-ink-muted mb-3">
                  Transaction Metadata
                </h4>
                <dl className="space-y-2 text-xs">
                  {selectedPayment.pricingAmount != null && selectedPayment.pricingCurrency && selectedPayment.pricingCurrency !== selectedPayment.currency && (
                    <div className="flex justify-between gap-4">
                      <dt className="text-ink-muted">Customer price before conversion:</dt>
                      <dd className="font-semibold text-ink">
                        {formatCurrencyAmount(selectedPayment.pricingAmount, { code: selectedPayment.pricingCurrency, decimals: 2 })}
                      </dd>
                    </div>
                  )}
                  {selectedPayment.exchangeRate && (
                    <div className="flex justify-between gap-4">
                      <dt className="text-ink-muted">Conversion rate ({selectedPayment.exchangeRateDate}):</dt>
                      <dd className="font-semibold text-ink">1 {selectedPayment.pricingCurrency} = {Number(selectedPayment.exchangeRate).toFixed(4)} {selectedPayment.currency}</dd>
                    </div>
                  )}
                  <div className="flex justify-between items-center">
                    <dt className="text-ink-muted">Payment Transaction ID:</dt>
                    <dd className="font-mono font-semibold text-ink flex items-center gap-1.5">
                      <span>{selectedPayment.transactionId || "—"}</span>
                      {selectedPayment.transactionId && selectedPayment.transactionId !== "—" && (
                        <button
                          type="button"
                          onClick={() => copyToClipboard(selectedPayment.transactionId, "tx_modal")}
                          className="text-ink-muted hover:text-ink p-0.5"
                        >
                          <Icon name="copy" className="h-3 w-3" />
                        </button>
                      )}
                      {copiedKey === "tx_modal" && (
                        <span className="text-[10px] text-green-600 font-bold">Copied</span>
                      )}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-ink-muted">Payment Gateway:</dt>
                    <dd className="font-semibold text-ink">{selectedPayment.paymentProvider || selectedPayment.paymentMethod || "Payment gateway"}</dd>
                  </div>
                  {selectedPayment.providerOrderId && (
                    <div className="flex justify-between">
                      <dt className="text-ink-muted">Gateway Order ID:</dt>
                      <dd className="font-mono text-ink">{selectedPayment.providerOrderId}</dd>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <dt className="text-ink-muted">Customer Email:</dt>
                    <dd className="font-semibold text-ink">
                      {selectedPayment.customerEmail || selectedPayment.email || "—"}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-ink-muted">Associated Reservation PNR:</dt>
                    <dd className="font-mono font-bold text-brand-700">
                      {selectedPayment.pnr || "—"}
                    </dd>
                  </div>
                  {selectedPayment.paidAt && (
                    <div className="flex justify-between">
                      <dt className="text-ink-muted">Paid Date & Time:</dt>
                      <dd className="font-medium text-ink">{formatDateTime(selectedPayment.paidAt)}</dd>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <dt className="text-ink-muted">Created Date:</dt>
                    <dd className="font-medium text-ink">{formatDateTime(selectedPayment.createdAt)}</dd>
                  </div>
                </dl>
              </div>

              {/* Footer */}
              <div className="flex justify-end border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => setSelectedPayment(null)}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-ink shadow-sm hover:bg-slate-50 transition"
                >
                  Close
                </button>
              </div>
            </div>
          )}
        </Modal>
      )}
    </div>
  );
}
