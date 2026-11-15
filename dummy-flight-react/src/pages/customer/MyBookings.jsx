import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useCustomerAuth } from "@context/CustomerAuthContext";
import { downloadCustomerBookingDocument, getCustomerBookings } from "@services/customer";
import { flightDate } from "@utils/format";
import { formatCurrencyAmount } from "@context/CurrencyContext";

export default function MyBookings() {
  const { customer, isAuthenticated, loading: authLoading } = useCustomerAuth();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [downloadingId, setDownloadingId] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    if (authLoading) return undefined;
    if (!isAuthenticated) { setLoading(false); return undefined; }
    let active = true;
    setLoading(true);
    getCustomerBookings()
      .then((response) => { if (active) setBookings(response?.data || []); })
      .catch((requestError) => { if (active) setError(requestError?.message || "Could not load your orders."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [isAuthenticated, authLoading]);

  const filtered = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return bookings;
    return bookings.filter((order) => [order.orderId, order.route?.origin, order.route?.destination, order.paymentStatus]
      .some((value) => String(value || "").toLowerCase().includes(query)));
  }, [bookings, searchQuery]);

  const amount = (order) => formatCurrencyAmount(Number(order.amount) || 0, { code: order.currency || "INR", decimals: 2 });
  const date = (value) => value ? new Date(value).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : "—";
  const download = async (order) => {
    try {
      setDownloadingId(order.id);
      await downloadCustomerBookingDocument(order.orderId || order.id);
    } catch (downloadError) {
      setError(downloadError?.message || "Could not download this document.");
    } finally { setDownloadingId(null); }
  };

  if (authLoading || loading) return <section className="min-h-[65vh] bg-slate-50 px-4 py-16"><div className="mx-auto max-w-md rounded-2xl border border-slate-100 bg-white p-10 text-center shadow-sm"><div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-blue-600 border-t-transparent"/><p className="mt-4 text-sm font-semibold text-slate-700">Loading your orders…</p></div></section>;

  if (!isAuthenticated) return <section className="min-h-[65vh] bg-slate-50 px-4 py-16"><div className="mx-auto max-w-md rounded-2xl border border-slate-100 bg-white p-10 text-center shadow-sm"><h1 className="text-2xl font-bold text-[#102a43]">Sign in to view your orders</h1><p className="mt-3 text-sm text-slate-600">Verify your email to securely access your order history and documents.</p><Link to="/login?returnTo=%2Faccount" className="btn-primary mt-6 inline-flex">Sign in</Link></div></section>;

  return (
    <section className="min-h-[70vh] bg-slate-50 px-4 py-10 sm:py-14">
      <div className="mx-auto max-w-6xl">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div><p className="text-xs font-bold uppercase tracking-[.18em] text-blue-700">Your account</p><h1 className="mt-2 text-3xl font-black text-[#102a43]">Order history</h1><p className="mt-1 text-sm text-slate-600">Signed in as {customer?.email}</p></div>
          <Link to="/#flight-search" className="btn-primary">Search flights</Link>
        </div>
        {error && <div role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
        {bookings.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white px-6 py-14 text-center shadow-sm"><h2 className="text-xl font-bold text-[#102a43]">No orders yet</h2><p className="mt-2 text-sm text-slate-600">Orders made with this verified email will appear here.</p><Link to="/#flight-search" className="btn-primary mt-6 inline-flex">Explore flight options</Link></div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4">
              <h2 className="font-bold text-[#102a43]">Your orders <span className="ml-1 text-sm font-medium text-slate-500">({filtered.length})</span></h2>
              <label className="sr-only" htmlFor="order-search">Search orders</label><input id="order-search" value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder="Search order or route" className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm sm:w-64" />
            </div>
            <div className="hidden overflow-x-auto md:block"><table className="w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr>{["Order ID", "Booking date", "Route", "Travel date", "Amount", "Payment status", "Document"].map((heading) => <th key={heading} className="px-4 py-3 font-bold">{heading}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{filtered.map((order) => <tr key={order.id} className="hover:bg-slate-50"><td className="px-4 py-4 font-mono text-xs font-semibold text-[#102a43]">{order.orderId}</td><td className="px-4 py-4">{date(order.bookingDate)}</td><td className="px-4 py-4 font-semibold">{order.route?.origin || "—"} → {order.route?.destination || "—"}</td><td className="px-4 py-4">{flightDate(order.travelDate) || "—"}</td><td className="px-4 py-4 font-bold">{amount(order)}</td><td className="px-4 py-4"><PaymentStatus status={order.paymentStatus}/></td><td className="px-4 py-4"><DocumentButton order={order} busy={downloadingId === order.id} onDownload={() => download(order)}/></td></tr>)}</tbody></table></div>
            <div className="divide-y divide-slate-100 md:hidden">{filtered.map((order) => <article key={order.id} className="p-4"><div className="flex items-start justify-between gap-3"><div><p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Order ID</p><p className="mt-1 break-all font-mono text-sm font-bold text-[#102a43]">{order.orderId}</p></div><PaymentStatus status={order.paymentStatus}/></div><div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-sm"><Detail label="Route" value={`${order.route?.origin || "—"} → ${order.route?.destination || "—"}`}/><Detail label="Amount" value={amount(order)}/><Detail label="Booked" value={date(order.bookingDate)}/><Detail label="Travel date" value={flightDate(order.travelDate) || "—"}/></div><div className="mt-4"><DocumentButton order={order} busy={downloadingId === order.id} onDownload={() => download(order)}/></div></article>)}</div>
          </div>
        )}
      </div>
    </section>
  );
}

function PaymentStatus({ status }) {
  const paid = status === "paid" || status === "confirmed";
  const label = String(status || "pending").replace(/^./, (letter) => letter.toUpperCase());
  return <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold ${paid ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>{label}</span>;
}

function DocumentButton({ order, busy, onDownload }) {
  if (!order.canDownload) return <span className="text-xs text-slate-500">Available after payment</span>;
  return <button type="button" disabled={busy} onClick={onDownload} className="inline-flex items-center gap-2 rounded-lg bg-[#102a43] px-3 py-2 text-xs font-bold text-white hover:bg-[#0a1e33] disabled:opacity-60">{busy ? "Preparing…" : "Download document"}</button>;
}

function Detail({ label, value }) {
  return <div><p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{label}</p><p className="mt-1 font-semibold text-slate-800">{value}</p></div>;
}
