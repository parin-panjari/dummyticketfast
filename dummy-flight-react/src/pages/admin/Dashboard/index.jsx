import { useEffect, useState, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import StatCard from "@components/admin/StatCard";
import StatusBadge from "@components/admin/StatusBadge";
import Icon from "@components/admin/Icon";
import { getDashboardStats } from "@services/admin";
import { formatCurrencyAmount } from "@context/CurrencyContext";

const KPI_ICONS = {
  revenue: "coins",
  bookings: "ticket",
  pending: "card",
  users: "users",
};

export default function Dashboard() {
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [dashboardData, setDashboardData] = useState({
    kpis: [],
    revenueSeries: [],
    statusBreakdown: [],
    topAirlines: [],
    recentBookings: [],
    totalStatus: 0,
  });

  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await getDashboardStats();
      if (res?.data) {
        setDashboardData({
          kpis: res.data.kpis || [],
          revenueSeries: res.data.revenueSeries || [],
          statusBreakdown: res.data.statusBreakdown || [],
          topAirlines: res.data.topAirlines || [],
          recentBookings: res.data.recentBookings || [],
          totalStatus: res.data.totalStatus || 0,
        });
      }
    } catch (err) {
      console.error("Failed to load dashboard:", err);
      setError(
        err?.response?.data?.message ||
          "Failed to load analytics data. Please check your connection and try again."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const {
    kpis,
    revenueSeries,
    statusBreakdown,
    topAirlines,
    recentBookings,
    totalStatus,
  } = dashboardData;

  const calculatedTotalStatus =
    totalStatus || statusBreakdown.reduce((s, d) => s + (d.value || 0), 0);

  const maxCarrierBookings = Math.max(
    ...(topAirlines || []).map((a) => a.bookings || 0),
    1
  );
  const totalCarrierBookings =
    (topAirlines || []).reduce((s, a) => s + (a.bookings || 0), 0) || 1;

  if (loading && !kpis.length) {
    return (
      <div className="flex min-h-[420px] flex-col items-center justify-center gap-3">
        <div className="h-9 w-9 animate-spin rounded-full border-2 border-brand-600 border-t-transparent" />
        <p className="text-sm font-medium text-ink-muted">Loading dashboard analytics...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Error alert */}
      {error && (
        <div className="flex items-center justify-between rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 border border-red-100">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-red-500" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={fetchDashboard}
            className="text-xs font-semibold underline hover:text-red-800"
          >
            Retry
          </button>
        </div>
      )}

      {/* Header with Quick Refresh */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-ink">Overview Analytics</h2>
          <p className="text-xs text-ink-muted">Live performance across bookings, revenue, and customers</p>
        </div>
        <button
          type="button"
          onClick={fetchDashboard}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-ink-soft shadow-xs transition-colors hover:bg-slate-50 disabled:opacity-50"
        >
          <Icon name="refresh" className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map(({ key, ...rest }) => (
          <StatCard key={key} {...rest} icon={KPI_ICONS[key] || "coins"} />
        ))}
      </div>

      {/* Charts row */}
      <div className="grid gap-4 lg:grid-cols-3">
        {/* Revenue trend */}
        <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="font-bold text-ink">Revenue & bookings</h3>
              <p className="text-xs text-ink-muted">Last 14 days</p>
            </div>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={revenueSeries} margin={{ left: -18, right: 8, top: 8 }}>
                <defs>
                  <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#2342f5" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#2342f5" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#eef2f7" vertical={false} />
                <XAxis
                  dataKey="day"
                  tick={{ fontSize: 11, fill: "#94a3b8" }}
                  tickLine={false}
                  axisLine={false}
                  interval={1}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: "#94a3b8" }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  contentStyle={{ borderRadius: 8, border: "1px solid #eef2f7", fontSize: 12 }}
                  formatter={(v, n) =>
                    n === "revenue" ? [formatCurrencyAmount(Number(v), { code: "USD", decimals: 2 }), "Revenue"] : [v, "Bookings"]
                  }
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#2342f5"
                  strokeWidth={2.5}
                  fill="url(#rev)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Status donut */}
        <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
          <h3 className="font-bold text-ink">Bookings by status</h3>
          <p className="text-xs text-ink-muted">All time</p>
          <div className="relative mt-2 h-48">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusBreakdown}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={55}
                  outerRadius={80}
                  paddingAngle={2}
                  stroke="none"
                >
                  {statusBreakdown.map((d) => (
                    <Cell key={d.name} fill={d.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: 8, border: "1px solid #eef2f7", fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-extrabold text-ink">{calculatedTotalStatus}</span>
              <span className="text-xs text-ink-muted">total</span>
            </div>
          </div>
          <ul className="mt-3 space-y-1.5">
            {statusBreakdown.map((d) => (
              <li key={d.name} className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-2 text-ink-soft">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: d.color }} />
                  {d.name}
                </span>
                <span className="font-semibold text-ink">{d.value}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Airlines + recent bookings */}
      <div className="grid gap-4 lg:grid-cols-3">
        {/* Top airlines */}
        <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm flex flex-col justify-between">
          <div>
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-ink">Top airlines</h3>
                <p className="text-xs text-ink-muted">By confirmed bookings</p>
              </div>
              {topAirlines?.length > 0 && (
                <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-[11px] font-semibold text-brand-700">
                  {topAirlines.length} {topAirlines.length === 1 ? "carrier" : "carriers"}
                </span>
              )}
            </div>

            {topAirlines && topAirlines.length > 0 ? (
              <div className="space-y-4 pt-1">
                {topAirlines.map((airline) => {
                  const pct = Math.round((airline.bookings / totalCarrierBookings) * 100);
                  const barWidth = Math.max(
                    8,
                    Math.round((airline.bookings / maxCarrierBookings) * 100)
                  );

                  return (
                    <div key={airline.name} className="group space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2 min-w-0">
                          {airline.logo ? (
                            <img
                              src={airline.logo}
                              alt={airline.name}
                              className="h-6 w-6 shrink-0 rounded-md object-contain bg-slate-50 border border-slate-100 p-0.5"
                              onError={(e) => {
                                e.target.style.display = "none";
                              }}
                            />
                          ) : (
                            <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-brand-50 text-[10px] font-bold text-brand-700">
                              {airline.code || airline.name.slice(0, 2).toUpperCase()}
                            </span>
                          )}
                          <span
                            className="font-semibold text-ink truncate"
                            title={airline.name}
                          >
                            {airline.name}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="font-bold text-ink">{airline.bookings}</span>
                          <span className="text-[11px] font-medium text-ink-muted">
                            ({pct}%)
                          </span>
                        </div>
                      </div>

                      <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-linear-to-r from-brand-600 to-blue-400 transition-all duration-500 group-hover:brightness-105"
                          style={{ width: `${barWidth}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="flex min-h-[200px] flex-col items-center justify-center text-center">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-slate-100 text-ink-muted mb-2">
                  <Icon name="airplane" className="h-5 w-5" />
                </span>
                <p className="text-xs font-medium text-ink-muted">
                  No confirmed airline bookings recorded yet
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Recent bookings */}
        <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="font-bold text-ink">Recent bookings</h3>
              <p className="text-xs text-ink-muted">Latest flight reservations</p>
            </div>
            <Link
              to="/admin/bookings"
              className="inline-flex items-center gap-1 text-sm font-semibold text-brand-600 hover:text-brand-700 transition-colors"
            >
              View all →
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-ink-muted">
                  <th className="pb-2 pr-4 font-semibold">PNR</th>
                  <th className="pb-2 pr-4 font-semibold">Customer</th>
                  <th className="pb-2 pr-4 font-semibold">Route</th>
                  <th className="pb-2 pr-4 font-semibold">Amount</th>
                  <th className="pb-2 pr-4 font-semibold">Status</th>
                  <th className="pb-2 font-semibold">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {recentBookings.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-xs text-ink-muted">
                      No recent bookings found.
                    </td>
                  </tr>
                ) : (
                  recentBookings.map((b) => (
                    <tr
                      key={b.id || b.ref}
                      onClick={() => navigate("/admin/bookings")}
                      className="cursor-pointer hover:bg-slate-50 transition-colors"
                    >
                      {/* PNR: standard sans-serif font, no font-mono */}
                      <td className="py-3 pr-4 text-xs font-semibold text-brand-700">
                        {b.ref}
                      </td>
                      <td
                        className="py-3 pr-4 text-xs font-medium text-ink max-w-[180px] truncate"
                        title={b.customer}
                      >
                        {b.customer}
                      </td>
                      <td className="py-3 pr-4 text-xs font-medium text-ink-soft">
                        {b.route}
                      </td>
                      {/* Amount: standard sans-serif font, no font-mono */}
                      <td className="py-3 pr-4 text-xs font-bold text-ink">
                        {b.amount}
                      </td>
                      <td className="py-3 pr-4">
                        <StatusBadge status={b.status} />
                      </td>
                      <td className="py-3 text-xs text-ink-muted whitespace-nowrap">
                        {b.date}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
