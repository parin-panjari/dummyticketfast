import { useEffect, useRef, useState } from "react";
import Icon from "@components/admin/Icon";

const toMajor = (minor, decimals) => Number(minor) / 10 ** decimals;
const toMajorStr = (minor, decimals) =>
  minor === undefined || minor === null ? "" : toMajor(minor, decimals).toFixed(decimals);

/**
 * A single editable price cell. Saves on blur / Enter when the value changed,
 * clears the price when emptied, and shows its own save state.
 */
function PriceCell({ productKey, currency, amountMinor, onSave, onClear }) {
  const stored = toMajorStr(amountMinor, currency.decimals);
  const [value, setValue] = useState(stored);
  const [state, setState] = useState("idle"); // idle | saving | saved | error
  const [msg, setMsg] = useState("");
  // Tracks the value we last committed, so the parent refreshing the price map
  // after our own save doesn't wipe the "saved" tick or the text we typed.
  const committedRef = useRef(stored);

  // Resync only when the value changed elsewhere (a reload, another editor).
  useEffect(() => {
    if (stored === committedRef.current) return;
    committedRef.current = stored;
    setValue(stored);
    setState("idle");
    setMsg("");
  }, [stored]);

  const commit = async () => {
    const trimmed = value.trim();

    // Emptied an existing price -> clear it.
    if (trimmed === "") {
      if (amountMinor === undefined || amountMinor === null) return;
      try {
        setState("saving");
        await onClear(productKey, currency.code);
        committedRef.current = "";
        setState("idle");
      } catch (err) {
        setState("error");
        setMsg(err?.message || "Could not clear");
      }
      return;
    }

    const num = Number(trimmed);
    if (!Number.isFinite(num) || num < 0) {
      setState("error");
      setMsg("Invalid");
      return;
    }
    // No change -> nothing to do.
    if (stored !== "" && num === toMajor(amountMinor, currency.decimals)) {
      setState("idle");
      return;
    }

    try {
      setState("saving");
      const savedMinor = await onSave(productKey, currency.code, num);
      const newStr = toMajorStr(savedMinor, currency.decimals);
      committedRef.current = newStr;
      setValue(newStr);
      setState("saved");
      setTimeout(() => setState((s) => (s === "saved" ? "idle" : s)), 1600);
    } catch (err) {
      setState("error");
      setMsg(err?.message || "Could not save");
    }
  };

  const ring =
    state === "error"
      ? "border-red-300 focus:border-red-400 focus:ring-red-100"
      : state === "saved"
      ? "border-green-300 focus:border-green-400 focus:ring-green-100"
      : "border-slate-200 focus:border-brand-500 focus:ring-brand-100";

  return (
    <div className="ml-auto w-44">
      <div className="relative">
        <span className="pointer-events-none absolute inset-y-0 left-0 grid w-8 place-items-center text-sm font-semibold text-ink-muted">
          {currency.symbol}
        </span>
        <input
          inputMode="decimal"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onFocus={(e) => e.target.select()}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.target.blur();
            if (e.key === "Escape") {
              setValue(stored);
              e.target.blur();
            }
          }}
          placeholder="-"
          className={`w-full rounded-xl border bg-white py-2 pl-8 pr-7 text-right text-sm font-semibold text-ink tabular-nums transition focus:outline-none focus:ring-4 ${ring}`}
        />
        <span className="pointer-events-none absolute inset-y-0 right-2 grid place-items-center">
          {state === "saving" && (
            <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-brand-200 border-t-brand-600" />
          )}
          {state === "saved" && <Icon name="check" className="h-4 w-4 text-green-600" />}
        </span>
      </div>
      {state === "error" && <p className="mt-1 text-xs text-red-600">{msg}</p>}
    </div>
  );
}

/**
 * The product × currency price matrix. Each cell is the per-passenger price of
 * a product in that currency.
 */
export default function PriceGrid({ products, currencies, priceMap, onSave, onClear }) {
  if (!products.length || !currencies.length) {
    return (
      <p className="px-5 py-8 text-center text-sm text-ink-muted">
        No products or currencies to price yet.
      </p>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-separate border-spacing-0 text-left">
        <thead>
          <tr>
            <th className="sticky left-0 z-10 w-full bg-white px-5 py-3 text-xs font-semibold uppercase tracking-wide text-ink-muted">
              Reservation type
            </th>
            {currencies.map((c) => (
              <th key={c.code} className="px-3 py-3 text-xs font-semibold text-ink-muted">
                <span className="flex items-center justify-end gap-1.5">
                  <span className="font-mono text-ink-soft">{c.code}</span>
                  {c.isBase && (
                    <span className="rounded-full bg-brand-50 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-brand-700">
                      Default
                    </span>
                  )}
                  {c.status === "disabled" && (
                    <span className="rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500">
                      Off
                    </span>
                  )}
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {products.map((p) => (
            <tr key={p.key} className="align-top">
              <td className="sticky left-0 z-10 border-t border-slate-100 bg-white px-5 py-4">
                <p className="font-semibold text-ink">{p.name}</p>
                <p className="mt-0.5 max-w-xs text-xs leading-relaxed text-ink-muted">
                  {p.description}
                </p>
                {p.perPassenger && (
                  <span className="mt-2 inline-flex items-center gap-1 rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-ink-soft">
                    <Icon name="users" className="h-3 w-3" /> per passenger
                  </span>
                )}
              </td>
              {currencies.map((c) => (
                <td key={c.code} className="border-t border-slate-100 px-3 py-4">
                  <PriceCell
                    productKey={p.key}
                    currency={c}
                    amountMinor={priceMap[`${p.key}:${c.code}`]}
                    onSave={onSave}
                    onClear={onClear}
                  />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
