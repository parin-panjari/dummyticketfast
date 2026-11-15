import { useMemo, useState } from "react";
import { formatDuration } from "@utils/format";
import { deriveFilterOptions, defaultFilters, DEPARTURE_BUCKETS } from "../flightFilters";

export default function FlightFilters({ flights, filters, onChange }) {
  const opts = useMemo(() => deriveFilterOptions(flights), [flights]);
  const [airlineQuery, setAirlineQuery] = useState("");

  const toggleArr = (key, value) => {
    const arr = filters[key];
    const next = arr.includes(value) ? arr.filter((v) => v !== value) : [...arr, value];
    onChange({ ...filters, [key]: next });
  };
  const set = (patch) => onChange({ ...filters, ...patch });

  const maxDuration = filters.maxDuration ?? opts.durationMax;

  const airlines = opts.airlines.filter((a) =>
    a.name.toLowerCase().includes(airlineQuery.trim().toLowerCase())
  );

  const anyActive =
    filters.stops.length ||
    filters.buckets.length ||
    filters.airlines.length ||
    filters.maxDuration != null;

  return (
    <div className="dtf-filter-card no-scrollbar max-h-[calc(100vh-2rem)] overflow-auto rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="flex items-center gap-2 font-bold text-ink">
          <svg viewBox="0 0 24 24" className="h-4 w-4 text-brand-600" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 5h18M6 12h12M10 19h4" />
          </svg>
          Filters
        </h3>
        {anyActive ? (
          <button
            type="button"
            onClick={() => onChange(defaultFilters)}
            className="text-xs font-semibold text-brand-600 hover:text-brand-700"
          >
            Clear all
          </button>
        ) : null}
      </div>

      {opts.stops.length > 0 && (
        <Section title="Stops">
          <div className="space-y-2">
            {opts.stops.map((s) => (
              <Check
                key={s.value}
                label={s.label}
                checked={filters.stops.includes(s.value)}
                onChange={() => toggleArr("stops", s.value)}
              />
            ))}
          </div>
        </Section>
      )}

      <Section title="Departure time">
        <div className="grid grid-cols-2 gap-2">
          {DEPARTURE_BUCKETS.map((b) => (
            <button
              key={b.value}
              type="button"
              onClick={() => toggleArr("buckets", b.value)}
              className={`rounded-lg border px-2 py-2 text-xs font-medium transition ${
                filters.buckets.includes(b.value)
                  ? "border-brand-500 bg-brand-50 text-brand-700"
                  : "border-slate-200 text-ink-soft hover:border-brand-300"
              }`}
            >
              {b.label}
            </button>
          ))}
        </div>
      </Section>

      {opts.airlines.length > 0 && (
        <Section title="Airlines">
          <input
            value={airlineQuery}
            onChange={(e) => setAirlineQuery(e.target.value)}
            placeholder="Search airlines"
            className="mb-2 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-100"
          />
          <div className="space-y-2">
            {airlines.map((a) => (
              <label key={a.code} className="flex cursor-pointer items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={filters.airlines.includes(a.code)}
                  onChange={() => toggleArr("airlines", a.code)}
                  className="h-4 w-4 flex-shrink-0 rounded border-slate-300 text-brand-600 focus:ring-brand-400"
                />
                {a.logo ? <img src={a.logo} alt="" className="h-4 w-4 flex-shrink-0 object-contain" /> : null}
                <span className="truncate text-ink-soft">{a.name}</span>
              </label>
            ))}
          </div>
        </Section>
      )}

      {opts.durationMax > opts.durationMin && (
        <Section title="Duration">
          <input
            type="range"
            min={opts.durationMin}
            max={opts.durationMax}
            value={maxDuration}
            onChange={(e) => set({ maxDuration: Number(e.target.value) })}
            className="w-full accent-brand-600"
          />
          <div className="mt-1 flex justify-between text-xs text-ink-muted">
            <span>{formatDuration(opts.durationMin)}</span>
            <span className="font-semibold text-ink">Up to {formatDuration(maxDuration)}</span>
          </div>
        </Section>
      )}
    </div>
  );
}

function Section({ title, children }) {
  return (
    <div className="border-t border-slate-100 py-4 first:border-t-0 first:pt-2">
      <p className="mb-3 text-sm font-semibold text-ink">{title}</p>
      {children}
    </div>
  );
}

function Check({ label, checked, onChange }) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-sm text-ink-soft">
      <input
        type="checkbox"
        checked={checked}
        onChange={onChange}
        className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-400"
      />
      {label}
    </label>
  );
}
