const STYLES = {
  paid: "bg-green-50 text-green-700 ring-green-200",
  pending: "bg-amber-50 text-amber-700 ring-amber-200",
  abandoned: "bg-amber-50 text-amber-700 ring-amber-200",
  cancelled: "bg-red-50 text-red-700 ring-red-200",
  expired: "bg-slate-100 text-slate-600 ring-slate-200",
  refunded: "bg-brand-50 text-brand-700 ring-brand-200",
};

export default function StatusBadge({ status }) {
  const norm = (status || "").toLowerCase();
  const style = STYLES[norm] || STYLES.expired;

  // When status is pending (unpaid review), display as Abandoned
  const label =
    norm === "pending" || norm === "abandoned"
      ? "Abandoned"
      : norm.charAt(0).toUpperCase() + norm.slice(1);

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${style}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />
      {label}
    </span>
  );
}
