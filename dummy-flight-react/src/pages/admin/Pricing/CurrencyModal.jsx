import { useEffect, useState } from "react";
import Modal from "@components/admin/Modal";

// Common currencies offered as one-click presets when adding a new one.
const PRESETS = [
  { code: "EUR", name: "Euro", symbol: "€", decimals: 2 },
  { code: "GBP", name: "British Pound", symbol: "£", decimals: 2 },
  { code: "INR", name: "Indian Rupee", symbol: "₹", decimals: 2 },
  { code: "AED", name: "UAE Dirham", symbol: "د.إ", decimals: 2 },
  { code: "AUD", name: "Australian Dollar", symbol: "A$", decimals: 2 },
  { code: "CAD", name: "Canadian Dollar", symbol: "C$", decimals: 2 },
  { code: "SGD", name: "Singapore Dollar", symbol: "S$", decimals: 2 },
  { code: "JPY", name: "Japanese Yen", symbol: "¥", decimals: 0 },
];

const EMPTY = { code: "", name: "", symbol: "", decimals: 2 };

/**
 * Add or edit a currency. When `currency` is passed the form is in edit mode
 * (code is locked). `onSubmit(values, isEdit)` should return a promise.
 */
export default function CurrencyModal({ open, onClose, onSubmit, currency }) {
  const isEdit = Boolean(currency);
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError("");
    setSaving(false);
    setForm(
      currency
        ? {
            code: currency.code,
            name: currency.name,
            symbol: currency.symbol,
            decimals: currency.decimals,
          }
        : EMPTY
    );
  }, [open, currency]);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const applyPreset = (p) => setForm({ ...p });

  const submit = async (e) => {
    e.preventDefault();
    setError("");

    const code = form.code.trim().toUpperCase();
    const name = form.name.trim();
    const symbol = form.symbol.trim();
    const decimals = Number(form.decimals);

    if (!isEdit && !/^[A-Za-z]{3}$/.test(code)) {
      setError("Enter a 3-letter currency code, like EUR.");
      return;
    }
    if (!name) return setError("Enter the currency name.");
    if (!symbol) return setError("Enter the currency symbol.");
    if (!Number.isInteger(decimals) || decimals < 0 || decimals > 4) {
      return setError("Decimal places must be a whole number from 0 to 4.");
    }

    try {
      setSaving(true);
      await onSubmit({ code, name, symbol, decimals }, isEdit);
    } catch (err) {
      setError(err?.message || "Something went wrong. Please try again.");
      setSaving(false);
    }
  };

  const field =
    "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-slate-400 transition focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-100";
  const label = "mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-muted";

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? `Edit ${currency?.code}` : "Add a currency"}
      subtitle={
        isEdit
          ? "Update how this currency is displayed."
          : "Pick a common one or enter the details manually."
      }
    >
      <form onSubmit={submit} className="space-y-4">
        {!isEdit && (
          <div>
            <span className={label}>Quick add</span>
            <div className="flex flex-wrap gap-2">
              {PRESETS.map((p) => (
                <button
                  key={p.code}
                  type="button"
                  onClick={() => applyPreset(p)}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                    form.code === p.code
                      ? "border-brand-500 bg-brand-50 text-brand-700"
                      : "border-slate-200 text-ink-soft hover:border-brand-300 hover:bg-slate-50"
                  }`}
                >
                  {p.symbol} {p.code}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={label} htmlFor="cur-code">Code</label>
            <input
              id="cur-code"
              className={`${field} font-mono uppercase ${isEdit ? "cursor-not-allowed bg-slate-50 text-ink-muted" : ""}`}
              value={form.code}
              onChange={set("code")}
              placeholder="EUR"
              maxLength={3}
              disabled={isEdit}
              autoComplete="off"
            />
          </div>
          <div>
            <label className={label} htmlFor="cur-symbol">Symbol</label>
            <input
              id="cur-symbol"
              className={field}
              value={form.symbol}
              onChange={set("symbol")}
              placeholder="€"
              maxLength={6}
              autoComplete="off"
            />
          </div>
        </div>

        <div>
          <label className={label} htmlFor="cur-name">Name</label>
          <input
            id="cur-name"
            className={field}
            value={form.name}
            onChange={set("name")}
            placeholder="Euro"
            autoComplete="off"
          />
        </div>

        <div>
          <label className={label} htmlFor="cur-decimals">Decimal places</label>
          <select id="cur-decimals" className={field} value={form.decimals} onChange={set("decimals")}>
            <option value={2}>2, e.g. 15.00 (most currencies)</option>
            <option value={0}>0, e.g. 1500 (JPY, KRW)</option>
            <option value={3}>3</option>
          </select>
        </div>

        {error && (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
        )}

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl px-4 py-2.5 text-sm font-semibold text-ink-soft transition hover:bg-slate-100"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 disabled:opacity-60"
          >
            {saving ? "Saving…" : isEdit ? "Save changes" : "Add currency"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
