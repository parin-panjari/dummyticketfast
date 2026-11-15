import { useEffect, useState, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import Icon from "@components/admin/Icon";
import StatCard from "@components/admin/StatCard";
import Modal from "@components/admin/Modal";
import useDebounce from "@hooks/useDebounce";
import useOnClickOutside from "@hooks/useOnClickOutside";
import { getAdminUsers, deleteAdminUser } from "@services/adminUsers";
import { formatCurrencyAmount } from "@context/CurrencyContext";

export default function Users() {
  const navigate = useNavigate();

  const [users, setUsers] = useState([]);
  const [stats, setStats] = useState({
    totalUniqueEmails: 0,
    totalReservations: 0,
    totalSpentAcrossUsers: 0,
    repeatCustomers: 0,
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
  const [sortBy, setSortBy] = useState("newest");
  const [page, setPage] = useState(1);

  // Actions
  const [deleteConfirmUser, setDeleteConfirmUser] = useState(null);
  const [actionBusyId, setActionBusyId] = useState("");
  const [copiedKey, setCopiedKey] = useState("");

  // 3-dots menu
  const [activeMenuId, setActiveMenuId] = useState(null);
  const menuRef = useRef(null);
  useOnClickOutside(menuRef, () => setActiveMenuId(null));

  // Load Users Data
  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await getAdminUsers({
        page,
        limit: 15,
        search: debouncedSearch,
        sort: sortBy,
      });

      if (res?.data) {
        setUsers(res.data.users || []);
        if (res.data.stats) setStats(res.data.stats);
        if (res.data.pagination) setPagination(res.data.pagination);
      }
    } catch (err) {
      console.error("Admin users load error:", err);
      setError(err?.message || "Failed to load users");
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, sortBy]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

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

  // Delete user
  const handleDeleteUser = async () => {
    if (!deleteConfirmUser) return;
    setActionBusyId(deleteConfirmUser.id);
    setFeedback("");
    try {
      await deleteAdminUser(encodeURIComponent(deleteConfirmUser.email));
      setFeedback(`Records for ${deleteConfirmUser.email} deleted.`);
      setDeleteConfirmUser(null);
      loadUsers();
    } catch (err) {
      setError(err?.message || "Failed to delete user records");
    } finally {
      setActionBusyId("");
      setTimeout(() => setFeedback(""), 4000);
    }
  };

  // Open dedicated user page
  const handleOpenUser = (u) => {
    setActiveMenuId(null);
    navigate(`/admin/users/${encodeURIComponent(u.email)}`);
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

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-extrabold text-ink sm:text-2xl">Customer Accounts</h1>
          <p className="mt-1 text-sm text-ink-muted">
            Track unique customer emails and view all reservations placed under each email.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadUsers}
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

      {/* KPI Stats */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Unique Customer Emails"
          value={stats.totalUniqueEmails ?? 0}
          icon="users"
          hint="Customers with bookings"
        />
        <StatCard
          label="Total Reservations"
          value={stats.totalReservations ?? 0}
          icon="ticket"
          hint="Across all customer emails"
        />
        <StatCard
          label="Total Settled Revenue"
          value={formatCurrencyAmount(stats.totalSpentAcrossUsers || 0, { code: "USD", decimals: 2 })}
          icon="coins"
          hint="From paid reservations"
        />
        <StatCard
          label="Repeat Customers"
          value={stats.repeatCustomers ?? 0}
          icon="check"
          hint="Emails with > 1 reservation"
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
              placeholder="Search email or PNR..."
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
              <option value="newest">Most Recent Booking</option>
              <option value="oldest">Earliest Customer</option>
              <option value="bookings_desc">Most Bookings</option>
              <option value="spent_desc">Highest Revenue</option>
            </select>
          </div>
        </div>
      </div>

      {/* Users Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
        {loading ? (
          <div className="grid min-h-[280px] place-items-center">
            <div className="flex flex-col items-center gap-2">
              <span className="h-8 w-8 animate-spin rounded-full border-2 border-brand-200 border-t-brand-600" />
              <p className="text-xs font-medium text-ink-muted">Loading customer accounts...</p>
            </div>
          </div>
        ) : users.length === 0 ? (
          <div className="grid min-h-[300px] place-items-center p-8 text-center">
            <div className="max-w-sm">
              <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-slate-100 text-ink-soft">
                <Icon name="users" className="h-6 w-6" />
              </span>
              <h3 className="mt-3 text-base font-bold text-ink">No customer emails found</h3>
              <p className="mt-1 text-xs text-ink-muted">
                {search
                  ? "Try clearing your search query."
                  : "Customer emails will appear here automatically when reservations are created."}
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
                  <th className="py-3.5 pl-6 pr-4">Customer Email</th>
                  <th className="py-3.5 px-4">Reservations</th>
                  <th className="py-3.5 px-4">Total Spent</th>
                  <th className="py-3.5 px-4">Latest PNR</th>
                  <th className="py-3.5 px-4">Last Booking Date</th>
                  <th className="py-3.5 pl-4 pr-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => {
                  const initial = (u.email || "?").charAt(0).toUpperCase();

                  return (
                    <tr
                      key={u.email}
                      className="group transition hover:bg-slate-50/80 cursor-pointer"
                      onClick={() => handleOpenUser(u)}
                    >
                      {/* Customer Email */}
                      <td className="py-4 pl-6 pr-4 align-middle whitespace-nowrap">
                        <div className="flex items-center gap-3">
                          <span className="grid h-8 w-8 flex-shrink-0 place-items-center rounded-full bg-brand-50 text-xs font-bold text-brand-700 border border-brand-100">
                            {initial}
                          </span>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-ink hover:text-brand-600 transition">
                              {u.email}
                            </span>
                            <button
                              type="button"
                              title="Copy Email"
                              onClick={(e) => {
                                e.stopPropagation();
                                copyToClipboard(u.email, `email_${u.email}`);
                              }}
                              className="text-ink-muted hover:text-ink transition p-0.5"
                            >
                              <Icon name="copy" className="h-3 w-3" />
                            </button>
                            {copiedKey === `email_${u.email}` && (
                              <span className="text-[10px] text-green-600 font-semibold">Copied!</span>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Reservations count */}
                      <td className="py-4 px-4 align-middle whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-ink">
                          <Icon name="ticket" className="h-3.5 w-3.5 text-brand-600" />
                          <span>{u.bookingsCount} {u.bookingsCount === 1 ? "Booking" : "Bookings"}</span>
                        </span>
                      </td>

                      {/* Total Spent */}
                      <td className="py-4 px-4 align-middle whitespace-nowrap">
                        <span className="text-xs font-bold text-ink">
                          {formatCurrencyAmount(u.totalSpent ?? 0, { code: "USD", decimals: 2 })}
                        </span>
                      </td>

                      {/* Latest PNR */}
                      <td className="py-4 px-4 align-middle whitespace-nowrap">
                        <span className="text-xs font-medium">
                          {u.latestPnr || "—"}
                        </span>
                      </td>

                      {/* Last Booking Date */}
                      <td className="py-4 px-4 align-middle text-xs text-ink-muted whitespace-nowrap">
                        {formatDateTime(u.lastBookingAt)}
                      </td>

                      {/* Actions: 3 dots */}
                      <td
                        className="py-4 pl-4 pr-6 align-middle text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div
                          className="relative inline-block text-left"
                          ref={activeMenuId === u.email ? menuRef : null}
                        >
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setActiveMenuId(activeMenuId === u.email ? null : u.email);
                            }}
                            title="Actions"
                            className={`grid h-8 w-8 place-items-center rounded-lg transition ${
                              activeMenuId === u.email
                                ? "bg-slate-100 text-ink shadow-inner"
                                : "text-ink-muted hover:bg-slate-100 hover:text-ink"
                            }`}
                          >
                            <Icon name="dotsVertical" className="h-4 w-4" />
                          </button>

                          {activeMenuId === u.email && (
                            <div
                              className="absolute right-0 top-full mt-1.5 w-48 rounded-xl border border-slate-100 bg-white p-1.5 shadow-xl ring-1 ring-slate-900/5 z-30"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <button
                                type="button"
                                onClick={() => handleOpenUser(u)}
                                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-semibold text-ink hover:bg-slate-50 transition"
                              >
                                <Icon name="eye" className="h-4 w-4 text-brand-600" />
                                <span>View Bookings</span>
                              </button>

                              <div className="my-1 border-t border-slate-100" />

                              <button
                                type="button"
                                onClick={() => {
                                  setActiveMenuId(null);
                                  setDeleteConfirmUser(u);
                                }}
                                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 transition"
                              >
                                <Icon name="trash" className="h-4 w-4 text-red-500" />
                                <span>Delete Records</span>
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
              of <span className="font-semibold text-ink">{pagination.total}</span> customer emails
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

      {/* Delete User Modal */}
      {deleteConfirmUser && (
        <Modal
          open={Boolean(deleteConfirmUser)}
          onClose={() => setDeleteConfirmUser(null)}
          title="Delete Customer Records"
          maxWidth="max-w-md"
        >
          <div className="space-y-4">
            <p className="text-sm text-ink-soft">
              Are you sure you want to delete all bookings associated with{" "}
              <b className="font-semibold text-ink">{deleteConfirmUser.email}</b>?
            </p>
            <p className="text-xs text-red-600 bg-red-50 p-2.5 rounded-lg border border-red-100">
              Warning: This will permanently remove all flight reservations placed with this email.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteConfirmUser(null)}
                className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-ink shadow-sm hover:bg-slate-50 transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteUser}
                disabled={actionBusyId === deleteConfirmUser.id}
                className="rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-red-700 transition disabled:opacity-50"
              >
                {actionBusyId === deleteConfirmUser.id ? "Deleting..." : "Delete Permanently"}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
