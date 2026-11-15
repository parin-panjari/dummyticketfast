import { useMemo, useRef, useState } from "react";
import useOnClickOutside from "@hooks/useOnClickOutside";

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const pad = (n) => String(n).padStart(2, "0");
const toISO = (y, m, d) => `${y}-${pad(m + 1)}-${pad(d)}`;

const parseISO = (s) => {
  if (!s) return null;
  const [y, m, d] = String(s).split("-").map(Number);
  if (!y || !m || !d) return null;
  return { y, m: m - 1, d };
};

const stampOf = (p) => (p ? new Date(p.y, p.m, p.d).getTime() : null);

const fmtShort = (s) => {
  const p = parseISO(s);
  if (!p) return "";
  return new Date(p.y, p.m, p.d).toLocaleDateString("en-US", { day: "numeric", month: "short" });
};

const fmtLong = (s) => {
  const p = parseISO(s);
  if (!p) return "";
  return new Date(p.y, p.m, p.d).toLocaleDateString("en-US", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
};

export default function DatePicker({
  range = false,
  value,
  onChange,
  startValue,
  endValue,
  onRangeChange,
  min,
  label,
  placeholder = "Select date",
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useOnClickOutside(ref, () => setOpen(false));

  const minDate = parseISO(min);
  const minStamp = stampOf(minDate);

  const start = range ? parseISO(startValue) : parseISO(value);
  const end = range ? parseISO(endValue) : null;
  const startStamp = stampOf(start);
  const endStamp = stampOf(end);

  const now = new Date();
  const [view, setView] = useState(() => {
    const base = start || minDate;
    return base ? { y: base.y, m: base.m } : { y: now.getFullYear(), m: now.getMonth() };
  });

  const grid = useMemo(() => {
    const startDay = new Date(view.y, view.m, 1).getDay();
    const daysInMonth = new Date(view.y, view.m + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < startDay; i += 1) cells.push(null);
    for (let d = 1; d <= daysInMonth; d += 1) cells.push(d);
    return cells;
  }, [view]);

  const dayStamp = (d) => new Date(view.y, view.m, d).getTime();
  const isDisabled = (d) => minStamp != null && dayStamp(d) < minStamp;
  const isStart = (d) => startStamp != null && dayStamp(d) === startStamp;
  const isEnd = (d) => endStamp != null && dayStamp(d) === endStamp;
  const inRange = (d) =>
    startStamp != null && endStamp != null && dayStamp(d) > startStamp && dayStamp(d) < endStamp;

  const cellClass = (d) => {
    if (isDisabled(d)) return "cursor-not-allowed text-slate-300";
    if (isStart(d) && endStamp != null) return "bg-brand-600 font-semibold text-white rounded-l-lg";
    if (isEnd(d)) return "bg-brand-600 font-semibold text-white rounded-r-lg";
    if (isStart(d)) return "bg-brand-600 font-semibold text-white rounded-lg";
    if (inRange(d)) return "bg-brand-50 text-brand-700";
    return "rounded-lg text-ink hover:bg-brand-50";
  };

  const pick = (d) => {
    if (isDisabled(d)) return;
    const iso = toISO(view.y, view.m, d);
    if (!range) {
      onChange(iso);
      setOpen(false);
      return;
    }
    if (!start || (start && end)) {
      onRangeChange(iso, null);
      return;
    }
    if (dayStamp(d) < startStamp) {
      onRangeChange(iso, null);
      return;
    }
    onRangeChange(startValue, iso);
    setOpen(false);
  };

  const toggle = () => {
    if (!open) {
      const base = start || minDate;
      setView(base ? { y: base.y, m: base.m } : { y: now.getFullYear(), m: now.getMonth() });
    }
    setOpen((o) => !o);
  };

  const prevMonth = () =>
    setView((v) => (v.m === 0 ? { y: v.y - 1, m: 11 } : { y: v.y, m: v.m - 1 }));
  const nextMonth = () =>
    setView((v) => (v.m === 11 ? { y: v.y + 1, m: 0 } : { y: v.y, m: v.m + 1 }));

  const display = range
    ? startValue && endValue
      ? `${fmtShort(startValue)} - ${fmtShort(endValue)}`
      : startValue
      ? `${fmtShort(startValue)} - ...`
      : ""
    : fmtLong(value);

  return (
    <div ref={ref} className="relative">
      {label && <span className="mb-1 block text-xs font-medium text-ink-soft">{label}</span>}
      <button
        type="button"
        onClick={toggle}
        className="flex h-[46px] w-full items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 text-left transition hover:border-slate-300 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100 cursor-pointer"
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 text-slate-500" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="4" width="18" height="18" rx="2" />
          <path d="M3 9h18M8 2v4M16 2v4" />
        </svg>
        <span className={`truncate text-sm font-medium ${display ? "text-slate-800" : "text-slate-500"}`}>
          {display || placeholder}
        </span>
      </button>

      {open && (
        <div className="absolute left-0 top-full z-[100] mt-2 max-h-[calc(100dvh-2rem)] w-[min(18rem,calc(100vw-2.25rem))] overflow-y-auto rounded-lg border border-slate-100 bg-white p-3 shadow-card">
          <div className="mb-2 flex items-center justify-between">
            <button type="button" onClick={prevMonth} className="grid h-8 w-8 place-items-center rounded-lg text-ink-soft transition hover:bg-slate-100" aria-label="Previous month">
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 6l-6 6 6 6" /></svg>
            </button>
            <span className="text-sm font-semibold text-ink">
              {MONTHS[view.m]} {view.y}
            </span>
            <button type="button" onClick={nextMonth} className="grid h-8 w-8 place-items-center rounded-lg text-ink-soft transition hover:bg-slate-100" aria-label="Next month">
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 6l6 6-6 6" /></svg>
            </button>
          </div>
          <div className="grid grid-cols-7 text-center">
            {WEEKDAYS.map((w) => (
              <span key={w} className="py-1 text-[11px] font-semibold uppercase text-ink-muted">{w}</span>
            ))}
            {grid.map((d, i) =>
              d === null ? (
                <span key={`e-${i}`} className="h-9" />
              ) : (
                <button
                  key={d}
                  type="button"
                  onClick={() => pick(d)}
                  disabled={isDisabled(d)}
                  className={`grid h-9 place-items-center text-sm transition ${cellClass(d)}`}
                >
                  {d}
                </button>
              )
            )}
          </div>
        </div>
      )}
    </div>
  );
}
