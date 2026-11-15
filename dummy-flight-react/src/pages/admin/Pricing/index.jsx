import { useCallback, useEffect, useMemo, useState } from "react";
import Icon from "@components/admin/Icon";
import Modal from "@components/admin/Modal";
import {
  getPricing,
  createCurrency,
  updateCurrency,
  deleteCurrency,
  savePrice,
  clearPrice,
  setDefaultCurrency,
} from "@services/admin";
import CurrencyModal from "./CurrencyModal";
import PriceGrid from "./PriceGrid";

export default function Pricing() {
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [currencies, setCurrencies] = useState([]);
  const [products, setProducts] = useState([]);
  const [priceMap, setPriceMap] = useState({});
  const [defaultCurrencyCode, setDefaultCurrencyCode] = useState("INR");

  const [modalCurrency, setModalCurrency] = useState(null); // currency being edited
  const [modalOpen, setModalOpen] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(null);
  const [removing, setRemoving] = useState(false);
  const [banner, setBanner] = useState(null); // { type, text }

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const res = await getPricing();
      const data = res.data || {};
      const map = {};
      (data.prices || []).forEach((p) => {
        map[`${p.productKey}:${p.currency}`] = p.amount;
      });
      setCurrencies(data.currencies || []);
      setDefaultCurrencyCode(data.defaultCurrencyCode || data.currencies?.find((c) => c.isBase)?.code || "INR");
      setProducts(data.products || []);
      setPriceMap(map);
    } catch (err) {
      setLoadError(err?.message || "Could not load pricing.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const flash = (type, text) => {
    setBanner({ type, text });
    setTimeout(() => setBanner(null), 3200);
  };

  // --- price cell callbacks (return the saved minor amount to the cell) ---
  const handleSavePrice = async (productKey, currency, major) => {
    const res = await savePrice({ productKey, currency, amount: major });
    const amount = res?.data?.price?.amount ?? 0;
    setPriceMap((m) => ({ ...m, [`${productKey}:${currency}`]: amount }));
    return amount;
  };

  const handleClearPrice = async (productKey, currency) => {
    await clearPrice(productKey, currency);
    setPriceMap((m) => {
      const next = { ...m };
      delete next[`${productKey}:${currency}`];
      return next;
    });
  };

  // --- currency add / edit ---
  const openAdd = () => {
    setModalCurrency(null);
    setModalOpen(true);
  };
  const openEdit = (currency) => {
    setModalCurrency(currency);
    setModalOpen(true);
  };

  const handleCurrencySubmit = async (values, isEdit) => {
    if (isEdit) {
      await updateCurrency(values.code, {
        name: values.name,
        symbol: values.symbol,
        decimals: values.decimals,
      });
      flash("success", `${values.code} updated`);
    } else {
      await createCurrency(values);
      flash("success", `${values.code} added`);
    }
    setModalOpen(false);
    await load();
  };

  const handleDefaultCurrencyChange = async (event) => {
    const code = event.target.value;
    try {
      await setDefaultCurrency(code);
      setDefaultCurrencyCode(code);
      flash("success", `${code} set as the default currency`);
      await load();
    } catch (err) {
      flash("error", err?.message || "Could not update the default currency");
    }
  };

  const toggleStatus = async (currency) => {
    const next = currency.status === "active" ? "disabled" : "active";
    try {
      await updateCurrency(currency.code, { status: next });
      await load();
    } catch (err) {
      flash("error", err?.message || "Could not update currency");
    }
  };

  const handleRemove = async () => {
    if (!confirmRemove) return;
    try {
      setRemoving(true);
      await deleteCurrency(confirmRemove.code);
      flash("success", `${confirmRemove.code} removed`);
      setConfirmRemove(null);
      await load();
    } catch (err) {
      flash("error", err?.message || "Could not remove currency");
    } finally {
      setRemoving(false);
    }
  };

  const activeCount = useMemo(
    () => currencies.filter((c) => c.status === "active").length,
    [currencies]
  );

  if (loading) {
    return (
      <div className="grid min-h-[50vh] place-items-center">
        <span className="h-8 w-8 animate-spin rounded-full border-2 border-brand-200 border-t-brand-600" />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="grid min-h-[50vh] place-items-center">
        <div className="max-w-sm text-center">
          <p className="text-sm text-ink-soft">{loadError}</p>
          <button
            type="button"
            onClick={load}
            className="mt-3 rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <p className="max-w-xl text-sm text-ink-muted">
          Set what each reservation costs per passenger, in each currency you
          sell in. Prices are charged exactly as entered, with no automatic
          conversion, so you stay in control of every market.
        </p>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700"
        >
          <Icon name="plus" className="h-4 w-4" /> Add currency
        </button>
      </div>

      {banner && (
        <div
          className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm ${
            banner.type === "error"
              ? "bg-red-50 text-red-700"
              : "bg-green-50 text-green-700"
          }`}
        >
          <Icon name={banner.type === "error" ? "close" : "check"} className="h-4 w-4" />
          {banner.text}
        </div>
      )}

      {/* Currencies */}
      <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-bold text-ink">Currencies</h2>
            <p className="text-xs text-ink-muted">
              {currencies.length} total · {activeCount} active
            </p>
          </div>
          <label className="flex items-center gap-2 text-xs font-semibold text-ink-muted">
            Default for unsupported regions
            <select value={defaultCurrencyCode} onChange={handleDefaultCurrencyChange} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-ink">
              {currencies.filter((currency) => currency.status === "active").map((currency) => (
                <option key={currency.code} value={currency.code}>{currency.code} · {currency.symbol}</option>
              ))}
            </select>
          </label>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {currencies.map((c) => (
            <div
              key={c.code}
              className={`rounded-xl border p-4 transition ${
                c.status === "disabled"
                  ? "border-slate-200 bg-slate-50"
                  : "border-slate-200 bg-white"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-50 text-base font-bold text-brand-700">
                    {c.symbol}
                  </span>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono font-bold text-ink">{c.code}</span>
                      {c.isBase && (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-brand-50 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-brand-700">
                          <Icon name="star" className="h-2.5 w-2.5" /> Default
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-ink-muted">{c.name}</p>
                  </div>
                </div>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                    c.status === "active"
                      ? "bg-green-50 text-green-700"
                      : "bg-slate-200 text-slate-600"
                  }`}
                >
                  {c.status === "active" ? "Active" : "Disabled"}
                </span>
              </div>

              <div className="mt-3 flex items-center gap-1 border-t border-slate-100 pt-3 text-xs">
                <button
                  type="button"
                  onClick={() => openEdit(c)}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 font-semibold text-ink-soft transition hover:bg-slate-100"
                >
                  <Icon name="pencil" className="h-3.5 w-3.5" /> Edit
                </button>
                {!c.isBase && (
                  <>
                    <button
                      type="button"
                      onClick={() => toggleStatus(c)}
                      className="inline-flex items-center gap-1 rounded-lg px-2 py-1 font-semibold text-ink-soft transition hover:bg-slate-100"
                    >
                      {c.status === "active" ? "Disable" : "Enable"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmRemove(c)}
                      className="ml-auto inline-flex items-center gap-1 rounded-lg px-2 py-1 font-semibold text-red-600 transition hover:bg-red-50"
                    >
                      <Icon name="trash" className="h-3.5 w-3.5" /> Remove
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Price grid */}
      <section className="rounded-2xl border border-slate-100 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="font-bold text-ink">Per-passenger pricing</h2>
            <p className="text-xs text-ink-muted">
              Enter a price to set it; clear a field to remove it. Changes save
              automatically.
            </p>
          </div>
        </div>
        <PriceGrid
          products={products}
          currencies={currencies}
          priceMap={priceMap}
          onSave={handleSavePrice}
          onClear={handleClearPrice}
        />
      </section>

      <CurrencyModal
        open={modalOpen}
        currency={modalCurrency}
        onClose={() => setModalOpen(false)}
        onSubmit={handleCurrencySubmit}
      />

      <Modal
        open={Boolean(confirmRemove)}
        onClose={() => setConfirmRemove(null)}
        title={`Remove ${confirmRemove?.code}?`}
        subtitle="This also deletes every price set in this currency. This can't be undone."
      >
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setConfirmRemove(null)}
            className="rounded-xl px-4 py-2.5 text-sm font-semibold text-ink-soft transition hover:bg-slate-100"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleRemove}
            disabled={removing}
            className="rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-red-700 disabled:opacity-60"
          >
            {removing ? "Removing…" : "Remove currency"}
          </button>
        </div>
      </Modal>
    </div>
  );
}
