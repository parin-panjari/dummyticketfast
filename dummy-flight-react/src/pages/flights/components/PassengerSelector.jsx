import { useRef, useState } from "react";
import useOnClickOutside from "@hooks/useOnClickOutside";
import CustomSelect from "@components/common/CustomSelect";

const CABINS = [
  { value: "economy", label: "Economy" },
  { value: "premium", label: "Premium Economy" },
  { value: "business", label: "Business" },
  { value: "first", label: "First" },
];

export default function PassengerSelector({ pax, cabin = "economy", onChange }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useOnClickOutside(ref, () => setOpen(false));

  const cabinLabel = CABINS.find((c) => c.value === cabin)?.label || "Economy";

  // Build trigger summary matching Booking.com: e.g. "1 adult · Economy"
  const getSummary = () => {
    const total = (pax.adults || 0) + (pax.children || 0) + (pax.infants || 0);
    if (total <= 1) {
      return `1 adult · ${cabinLabel}`;
    }
    if (!pax.children && !pax.infants) {
      return `${pax.adults} adults · ${cabinLabel}`;
    }
    return `${total} passengers · ${cabinLabel}`;
  };

  const setPax = (key, delta) => {
    const next = { ...pax, [key]: Math.max(0, (pax[key] || 0) + delta) };
    if (next.adults < 1) next.adults = 1;
    // Infants on lap cannot exceed adults
    if (next.infants > next.adults) next.infants = next.adults;
    onChange({ pax: next, cabin });
  };

  const handleCabinChange = (newCabin) => {
    onChange({ pax, cabin: newCabin });
  };

  return (
    <div ref={ref} className="relative">
      {/* Trigger button: matches uploaded screenshot style */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-slate-800 transition hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
      >
        <svg
          viewBox="0 0 24 24"
          className="h-4 w-4 shrink-0 text-slate-700"
          fill="currentColor"
        >
          <path d="M12 12a4 4 0 100-8 4 4 0 000 8zm0 2c-4.4 0-8 2.2-8 5v1h16v-1c0-2.8-3.6-5-8-5z" />
        </svg>
        <span>{getSummary()}</span>
      </button>

      {/* Popover Card */}
      {open && (
        <div className="absolute right-0 z-50 mt-2 w-80 sm:w-[350px] rounded-lg border border-slate-100 bg-white p-5 shadow-2xl ring-1 ring-black/5 animate-in fade-in zoom-in-95 duration-100">

          {/* Steppers */}
          <div className="space-y-4">
            <PassengerRow
              label="Adults"
              sublabel="12+ years old"
              value={pax.adults}
              onDec={() => setPax("adults", -1)}
              onInc={() => setPax("adults", 1)}
              min={1}
            />

            <PassengerRow
              label="Children"
              sublabel="2–11 years old"
              value={pax.children}
              onDec={() => setPax("children", -1)}
              onInc={() => setPax("children", 1)}
              min={0}
            />

            <PassengerRow
              label="Infants on lap"
              sublabel="Under 2 years old"
              value={pax.infants}
              onDec={() => setPax("infants", -1)}
              onInc={() => setPax("infants", 1)}
              min={0}
              max={pax.adults}
            />
          </div>

          {/* Custom Cabin Class Select */}
          <div className="mt-5">
            <CustomSelect
              value={cabin}
              options={CABINS}
              onChange={(val) => handleCabinChange(typeof val === "object" ? val?.value || val?.target?.value : val)}
            />
          </div>

          {/* Done Button on bottom right */}
          <div className="mt-5 flex justify-end">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-lg bg-blue-600 px-7 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 active:bg-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-1 cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function PassengerRow({ label, sublabel, value, onDec, onInc, min = 0, max = 9 }) {
  const isMin = value <= min;
  const isMax = max !== undefined && value >= max;

  return (
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm font-semibold text-slate-900">{label}</p>
        <p className="text-xs text-slate-500">{sublabel}</p>
      </div>

      <div className="flex items-center gap-3">
        {/* Minus button */}
        <button
          type="button"
          onClick={onDec}
          disabled={isMin}
          aria-label={`Decrease ${label}`}
          className={`grid h-8 w-8 place-items-center rounded-full border transition ${
            isMin
              ? "border-slate-300 text-slate-300 cursor-not-allowed"
              : "border-blue-600 text-blue-600 hover:bg-blue-50 active:bg-blue-100 cursor-pointer"
          }`}
        >
          <svg
            viewBox="0 0 24 24"
            className="h-4 w-4 stroke-[2.5]"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
          >
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
        </button>

        {/* Counter value */}
        <span className="w-5 text-center text-sm font-semibold text-slate-900 select-none">
          {value}
        </span>

        {/* Plus button */}
        <button
          type="button"
          onClick={onInc}
          disabled={isMax}
          aria-label={`Increase ${label}`}
          className={`grid h-8 w-8 place-items-center rounded-full border transition ${
            isMax
              ? "border-slate-300 text-slate-300 cursor-not-allowed"
              : "border-blue-600 text-blue-600 hover:bg-blue-50 active:bg-blue-100 cursor-pointer"
          }`}
        >
          <svg
            viewBox="0 0 24 24"
            className="h-4 w-4 stroke-[2.5]"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
          >
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
        </button>
      </div>
    </div>
  );
}

export { CABINS };
