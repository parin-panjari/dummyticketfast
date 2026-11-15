const stats = [
  { value: "50k+", label: "Reservations issued" },
  { value: "190+", label: "Countries supported" },
  { value: "4.8/5", label: "Average rating" },
  { value: "<5 min", label: "Average turnaround" },
];

export default function TrustBar() {
  return (
    <section className="border-y border-slate-100 bg-white">
      <div className="container-px grid grid-cols-2 gap-6 py-8 md:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="text-center">
            <div className="text-2xl font-extrabold text-ink sm:text-3xl">
              {s.value}
            </div>
            <div className="mt-1 text-xs font-medium uppercase tracking-wide text-ink-muted">
              {s.label}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
