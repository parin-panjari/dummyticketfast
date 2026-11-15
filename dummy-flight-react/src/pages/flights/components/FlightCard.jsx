import { useState } from "react";
import { formatDuration, stopsLabel, flightTime, flightSegments } from "@utils/format";
import FlightDetailsModal from "./FlightDetailsModal";

export default function FlightCard({ flight, priceLabel, onSelect, selecting }) {
  const [detailsOpen, setDetailsOpen] = useState(false);
  const segments = flightSegments(flight);
  const roundTrip = segments.length > 1;
  const layovers = segments.flatMap((s) => s.layovers || []);
  const firstLeg = (flight?.legs && flight.legs[0]) || {};
  const travelClass = flight.travelClass || flight.cabinClass || firstLeg.travelClass;

  return (
    <div className="dtf-flight-card rounded-lg border border-slate-100 bg-white p-5 shadow-sm transition hover:border-brand-200 hover:shadow-card">
      <div className="dtf-flight-card-main flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3 sm:w-48">
          {flight.airlineLogo ? (
            <img
              src={flight.airlineLogo}
              alt={flight.airline || "Airline"}
              className="h-9 w-9 rounded-lg object-contain"
            />
          ) : (
            <span className="grid h-9 w-9 place-items-center rounded-lg bg-slate-100 text-xs font-bold text-ink">
              {(flight.airlineCode || "-").slice(0, 2)}
            </span>
          )}
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-ink">
              {flight.airline || "Airline"}
            </p>
            <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
              <span className="text-xs text-ink-muted">{flight.airlineCode}</span>
              {travelClass && (
                <span
                  className={`inline-flex items-center rounded px-1.5 py-0.5 text-[11px] font-bold capitalize ${
                    String(travelClass).toLowerCase().includes("business")
                      ? "bg-purple-50 text-purple-700 border border-purple-200"
                      : String(travelClass).toLowerCase().includes("first")
                      ? "bg-amber-50 text-amber-700 border border-amber-200"
                      : String(travelClass).toLowerCase().includes("premium")
                      ? "bg-indigo-50 text-indigo-700 border border-indigo-200"
                      : "bg-blue-50 text-blue-700 border border-blue-100"
                  }`}
                >
                  {travelClass}
                </span>
              )}
              {roundTrip ? (
                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                  Round trip
                </span>
              ) : null}
            </div>
          </div>
        </div>

        <div className="flex-1 space-y-3 sm:mx-auto sm:max-w-[520px]">
          {segments.map((seg, i) => (
            <SegmentRow
              key={i}
              segment={seg}
              label={roundTrip ? (i === 0 ? "Outbound" : "Return") : null}
            />
          ))}
        </div>

        <div className="sm:w-52 sm:shrink-0 sm:text-right">
          {priceLabel && (
            <p className="mb-2 inline-flex max-w-full items-baseline gap-1 whitespace-nowrap text-lg font-extrabold text-ink sm:text-xl">
              <span>{priceLabel}</span>
              <span className="text-xs font-medium text-slate-400 sm:text-sm">/ Per Person</span>
            </p>
          )}
          <button
            type="button"
            disabled={selecting}
            onClick={() => onSelect?.(flight)}
            className="btn-primary w-full sm:w-auto disabled:opacity-75"
          >
            {selecting ? (
              <span className="flex items-center justify-center gap-1.5">
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                Selecting…
              </span>
            ) : (
              "Select"
            )}
          </button>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setDetailsOpen(true)}
            className="inline-flex items-center gap-1 text-sm font-semibold text-brand-600 hover:text-brand-700 cursor-pointer"
          >
            View flight details
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M6 9l6 6 6-6" />
            </svg>
          </button>

          <span className="inline-flex items-center gap-1.5 rounded-md bg-slate-100/90 border border-slate-200/80 px-2 py-0.5 text-xs text-slate-700">
            <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 text-brand-600 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="5" y="7" width="14" height="14" rx="2" />
              <path d="M9 7V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3" />
            </svg>
            7 kg cabin · 15 kg check-in
          </span>
        </div>
        {layovers.length > 0 && (
          <span className="truncate text-xs text-ink-muted">
            Layover:{" "}
            {layovers
              .map((l) => `${l.airportCode || l.airportName || ""} (${formatDuration(l.durationMinutes)})`)
              .join(", ")}
          </span>
        )}
      </div>

      <FlightDetailsModal
        flight={flight}
        priceLabel={priceLabel}
        open={detailsOpen}
        onClose={() => setDetailsOpen(false)}
        onSelect={onSelect}
      />
    </div>
  );
}

function SegmentRow({ segment, label }) {
  const dep = segment.departure || {};
  const arr = segment.arrival || {};
  return (
    <div>
      {label && (
        <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
          {label}
        </p>
      )}
      <div className="flex items-center justify-between gap-4">
        <div className="text-center">
          <p className="text-lg font-bold text-ink">{flightTime(dep.time)}</p>
          <p className="text-xs font-medium text-ink-muted">{dep.code}</p>
        </div>

        <div className="flex flex-1 flex-col items-center">
          <span className="text-xs text-ink-muted">{formatDuration(segment.durationMinutes)}</span>
          <div className="my-1 flex w-full items-center gap-1">
            <span className="h-2 w-2 rounded-full border-2 border-brand-400" />
            <span className="h-px flex-1 bg-slate-200" />
            <svg viewBox="0 0 24 24" className="h-4 w-4 text-brand-400" fill="currentColor">
              <path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5L21 16z" />
            </svg>
            <span className="h-px flex-1 bg-slate-200" />
            <span className="h-2 w-2 rounded-full border-2 border-brand-400" />
          </div>
          <span className="text-xs font-medium text-brand-600">{stopsLabel(segment.stops)}</span>
        </div>

        <div className="text-center">
          <p className="text-lg font-bold text-ink">{flightTime(arr.time)}</p>
          <p className="text-xs font-medium text-ink-muted">{arr.code}</p>
        </div>
      </div>
    </div>
  );
}
