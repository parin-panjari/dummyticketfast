import { useEffect } from "react";
import { formatDuration, flightTime, flightDate, stopsLabel, flightSegments } from "@utils/format";

export default function FlightDetailsModal({ flight, priceLabel, open, onClose, onSelect }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === "Escape" && onClose?.();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const segments = flightSegments(flight);
  const roundTrip = segments.length > 1;
  const first = segments[0] || {};
  const subtitle = roundTrip
    ? `${first.departure?.code} ⇄ ${first.arrival?.code} · Round trip`
    : `${first.departure?.code} → ${first.arrival?.code} · ${formatDuration(first.durationMinutes)} · ${stopsLabel(first.stops)}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-ink/40 backdrop-blur-sm" onClick={onClose} aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        className="relative flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-lg bg-white shadow-xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-6 py-4">
          <div>
            <h3 className="text-base font-bold text-ink">Flight details</h3>
            <p className="mt-0.5 text-sm text-ink-muted">{subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="-mr-1.5 grid h-8 w-8 place-items-center rounded-lg text-ink-muted transition hover:bg-slate-100 hover:text-ink"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>

        <div className="no-scrollbar flex-1 space-y-5 overflow-auto px-6 py-5">
          {segments.map((segment, si) => {
            const legs = Array.isArray(segment.legs) ? segment.legs : [];
            const layovers = Array.isArray(segment.layovers) ? segment.layovers : [];
            return (
              <div key={si} className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  {roundTrip && (
                    <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-brand-700">
                      {si === 0 ? "Outbound" : "Return"}
                    </span>
                  )}
                </div>

                {legs.length === 0 ? (
                  <p className="text-sm text-ink-muted">No segment details available.</p>
                ) : (
                  legs.map((leg, i) => (
                    <div key={leg.legNumber ?? i}>
                      <LegBlock leg={leg} />
                      {layovers[i] && <LayoverBlock layover={layovers[i]} />}
                    </div>
                  ))
                )}
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-4 border-t border-slate-100 px-6 py-4">
          <div>
            {priceLabel && (
              <p className="inline-flex items-baseline gap-1 whitespace-nowrap text-sm font-extrabold text-ink sm:text-base">
                <span>{priceLabel}</span>
                <span className="text-xs font-medium text-slate-400 sm:text-sm">/ Per Person</span>
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              onSelect?.(flight);
              onClose?.();
            }}
            className="btn-primary px-8"
          >
            Select
          </button>
        </div>
      </div>
    </div>
  );
}

function LegBlock({ leg }) {
  const dep = leg.departure || {};
  const arr = leg.arrival || {};
  return (
    <div className="rounded-xl border border-slate-100 p-4">
      <div className="mb-4 flex items-center gap-3">
        {leg.airlineLogo ? (
          <img src={leg.airlineLogo} alt="" className="h-8 w-8 rounded-lg object-contain" />
        ) : (
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-slate-100 text-xs font-bold text-ink">
            {(leg.airlineCode || "-").slice(0, 2)}
          </span>
        )}
        <div className="min-w-0">
          <p className="text-sm font-semibold text-ink">{leg.airline || "Airline"}</p>
          <p className="truncate text-xs text-ink-muted">
            {leg.airlineCode}
            {leg.flightNumber ? ` · ${leg.flightNumber}` : ""}
            {leg.aircraft ? ` · ${leg.aircraft}` : ""}
          </p>
        </div>
        {leg.travelClass && (
          <span
            className={`ml-auto rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
              String(leg.travelClass).toLowerCase().includes("business")
                ? "bg-purple-50 text-purple-700 border border-purple-200"
                : String(leg.travelClass).toLowerCase().includes("first")
                ? "bg-amber-50 text-amber-700 border border-amber-200"
                : "bg-blue-50 text-blue-700 border border-blue-100"
            }`}
          >
            {leg.travelClass}
          </span>
        )}
      </div>

      <div className="flex gap-4">
        <div className="flex flex-col items-center pt-1.5">
          <span className="h-2.5 w-2.5 rounded-full border-2 border-brand-500" />
          <span className="my-1 w-px flex-1 bg-slate-200" />
          <span className="h-2.5 w-2.5 rounded-full bg-brand-500" />
        </div>
        <div className="flex-1 space-y-6">
          <TimePoint time={dep.time} code={dep.code} name={dep.name} />
          <TimePoint time={arr.time} code={arr.code} name={arr.name} />
        </div>
        <div className="flex items-center text-xs font-medium text-ink-muted">
          {formatDuration(leg.durationMinutes)}
        </div>
      </div>

      {/* Baggage allowance & leg extras */}
      <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 text-xs">
        <span className="inline-flex items-center gap-1.5 rounded-md bg-slate-100/90 border border-slate-200/80 px-2 py-0.5 font-medium text-slate-700">
          <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 text-brand-600 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="5" y="7" width="14" height="14" rx="2" />
            <path d="M9 7V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3" />
          </svg>
          <span>Cabin: <strong className="font-semibold text-slate-900">7 kg</strong></span>
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-md bg-slate-100/90 border border-slate-200/80 px-2 py-0.5 font-medium text-slate-700">
          <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 text-brand-600 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="6" width="18" height="15" rx="2" />
            <path d="M8 6V3a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v3" />
          </svg>
          <span>Check-in: <strong className="font-semibold text-slate-900">15 kg</strong></span>
        </span>
        {leg.legroom && <span className="rounded-md bg-slate-100 px-2 py-0.5 text-ink-muted">Legroom {leg.legroom}</span>}
        {leg.overnight && <span className="rounded-md bg-amber-50 px-2 py-0.5 text-amber-700">Overnight</span>}
      </div>
    </div>
  );
}

function TimePoint({ time, code, name }) {
  return (
    <div>
      <p className="text-sm font-bold text-ink">
        {flightTime(time)} <span className="font-semibold text-ink-soft">{code}</span>
      </p>
      <p className="text-xs text-ink-muted">
        {flightDate(time)}
        {name ? ` · ${name}` : ""}
      </p>
    </div>
  );
}

function LayoverBlock({ layover }) {
  return (
    <div className="flex items-center gap-2 px-4 py-2 text-xs font-medium text-amber-700">
      <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
      Layover in {layover.airportCode || layover.airportName} · {formatDuration(layover.durationMinutes)}
      {layover.overnight ? " · overnight" : ""}
    </div>
  );
}
