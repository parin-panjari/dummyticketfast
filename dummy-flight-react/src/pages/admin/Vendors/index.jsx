import { useEffect, useState } from "react";
import Icon from "@components/admin/Icon";
import { listVendors, activateVendor } from "@services/admin";

export default function Vendors() {
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");

  const load = () => {
    setLoading(true);
    setError("");
    listVendors()
      .then((r) => setVendors(r.data?.vendors || []))
      .catch((e) => setError(e?.message || "Could not load vendors."))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const activate = async (key) => {
    setBusy(key);
    setError("");
    try {
      const r = await activateVendor(key);
      setVendors(r.data?.vendors || []);
    } catch (e) {
      setError(e?.message || "Could not activate vendor.");
    } finally {
      setBusy("");
    }
  };

  if (loading) {
    return (
      <div className="grid min-h-[50vh] place-items-center">
        <span className="h-8 w-8 animate-spin rounded-full border-2 border-brand-200 border-t-brand-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="max-w-xl text-sm text-ink-muted">
          Choose which provider powers flight search. Only one vendor can be
          active at a time, and the storefront search uses whichever is active.
        </p>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl bg-red-50 px-4 py-2.5 text-sm text-red-700">
          <Icon name="close" className="h-4 w-4" />
          {error}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {vendors.map((v) => {
          const isActive = v.active;
          const isBusy = busy === v.key;
          return (
            <div
              key={v.key}
              className={`rounded-2xl border p-5 shadow-sm transition ${
                isActive ? "border-brand-300 bg-brand-50/40 ring-1 ring-brand-200" : "border-slate-100 bg-white"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span
                    className={`grid h-11 w-11 flex-shrink-0 place-items-center rounded-xl ${
                      isActive ? "bg-brand-600 text-white" : "bg-slate-100 text-ink-soft"
                    }`}
                  >
                    <Icon name="server" />
                  </span>
                  <div>
                    <p className="font-bold text-ink">{v.name}</p>
                    <p className="text-xs text-ink-muted">{v.key}</p>
                  </div>
                </div>
                {isActive ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-green-50 px-2.5 py-0.5 text-xs font-semibold text-green-700">
                    <span className="h-1.5 w-1.5 rounded-full bg-green-500" />
                    Active
                  </span>
                ) : (
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-500">
                    Off
                  </span>
                )}
              </div>

              <p className="mt-3 text-sm text-ink-soft">{v.description}</p>

              <div className="mt-4 border-t border-slate-100 pt-4">
                {isActive ? (
                  <span className="text-sm font-semibold text-brand-700">Currently in use</span>
                ) : (
                  <button
                    type="button"
                    onClick={() => activate(v.key)}
                    disabled={isBusy}
                    className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:opacity-60"
                  >
                    {isBusy ? "Switching…" : "Set active"}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
