import { useEffect, useRef, useState } from "react";
import useAirportSearch from "../hooks/useAirportSearch";
import useOnClickOutside from "@hooks/useOnClickOutside";
import { airportLabel } from "@utils/format";

export default function AirportAutocomplete({
  value,
  onChange,
  label,
  placeholder = "City or airport",
  icon = "from",
  showIcon = false,
  className = "",
}) {
  const [inputValue, setInputValue] = useState(value ? airportLabel(value) : "");
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const wrapRef = useRef(null);
  useOnClickOutside(wrapRef, () => setOpen(false));

  useEffect(() => {
    if (value) setInputValue(airportLabel(value));
  }, [value]);

  const raw = inputValue.trim();
  const term = value && raw === airportLabel(value) ? value.code : raw;
  const { results, loading, minChars } = useAirportSearch(term, open);

  const handleInput = (e) => {
    setInputValue(e.target.value);
    setOpen(true);
    setActiveIndex(-1);
    if (value) onChange(null);
  };

  const handleSelect = (airport) => {
    onChange(airport);
    setInputValue(airportLabel(airport));
    setOpen(false);
    setActiveIndex(-1);
  };

  const handleClear = () => {
    onChange(null);
    setInputValue("");
    setActiveIndex(-1);
    setOpen(true);
  };

  const handleKeyDown = (e) => {
    if (!open && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
      setOpen(true);
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter") {
      if (activeIndex >= 0 && results[activeIndex]) {
        e.preventDefault();
        handleSelect(results[activeIndex]);
      }
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  };

  const typed = inputValue.trim();
  const needsMore = typed.length > 0 && typed.length < minChars;

  return (
    <div ref={wrapRef} className={`relative flex-1 ${open ? "z-40" : "z-10"} ${className}`}>
      {label && (
        <span className="mb-1 block text-xs font-medium text-ink-soft">{label}</span>
      )}
      <div className="flex h-[46px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100 transition">
        {showIcon && <PlaneIcon direction={icon} />}
        <input
          type="text"
          value={inputValue}
          onChange={handleInput}
          onFocus={() => setOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          autoComplete="off"
          className="w-full bg-transparent text-sm font-medium text-slate-800 placeholder:text-slate-500 focus:outline-none"
          role="combobox"
          aria-expanded={open}
          aria-autocomplete="list"
        />
        {value && (
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={handleClear}
            aria-label="Clear"
            className="grid h-5 w-5 shrink-0 place-items-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        )}
      </div>

      {open && (
        <ul className="absolute left-0 top-full z-50 mt-1.5 max-h-72 w-full min-w-[280px] overflow-auto rounded-lg border border-slate-200 bg-white py-1 shadow-xl">
          {loading && (
            <li className="px-4 py-3 text-sm text-ink-muted">Searching…</li>
          )}
          {!loading && typed.length < minChars && (
            <li className="px-4 py-3 text-sm text-ink-muted">
              {needsMore ? "Keep typing, at least 3 characters." : "Type at least 3 characters to search."}
            </li>
          )}
          {!loading && typed.length >= minChars && results.length === 0 && (
            <li className="px-4 py-3 text-sm text-ink-muted">No airports found.</li>
          )}
          {!loading &&
            typed.length >= minChars &&
            results.map((a, i) => (
              <li key={`${a.code}-${i}`}>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => handleSelect(a)}
                  onMouseEnter={() => setActiveIndex(i)}
                  className={`flex w-full items-center gap-3 px-4 py-2.5 text-left transition ${
                    i === activeIndex ? "bg-brand-50" : "hover:bg-slate-50"
                  }`}
                >
                  <span className="grid h-8 w-10 flex-shrink-0 place-items-center rounded-md bg-slate-100 text-xs font-bold text-ink">
                    {a.code}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium text-ink">
                      {a.city || a.name}
                      {a.country ? <span className="text-ink-muted">, {a.country}</span> : null}
                    </span>
                    <span className="block truncate text-xs text-ink-muted">{a.name}</span>
                  </span>
                </button>
              </li>
            ))}
        </ul>
      )}
    </div>
  );
}

function PlaneIcon({ direction }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`h-4 w-4 flex-shrink-0 text-brand-500 ${direction === "to" ? "scale-x-[-1]" : ""}`}
      fill="currentColor"
    >
      <path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5L21 16z" />
    </svg>
  );
}
