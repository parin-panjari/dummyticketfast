import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { getPublicPricing } from "@services/pricing";

const CurrencyContext = createContext(null);
const COOKIE_NAME = "dtf_currency";
const COOKIE_SOURCE = "dtf_currency_source";

export const CURRENCY_MARKETS = [
  { code: "INR", symbol: "₹", flag: "🇮🇳", label: "India" },
  { code: "USD", symbol: "$", flag: "🇺🇸", label: "United States" },
  { code: "GBP", symbol: "£", flag: "🇬🇧", label: "United Kingdom" },
  { code: "EUR", symbol: "€", flag: "🇪🇺", label: "Europe" },
  { code: "AED", symbol: "AED", flag: "🇦🇪", label: "United Arab Emirates" },
  { code: "AUD", symbol: "A$", flag: "🇦🇺", label: "Australia" },
  { code: "CAD", symbol: "C$", flag: "🇨🇦", label: "Canada" },
];

const readCookie = (name) => {
  const entry = document.cookie.split("; ").find((part) => part.startsWith(`${name}=`));
  return entry ? decodeURIComponent(entry.slice(name.length + 1)) : "";
};

const writeCookie = (name, value) => {
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${name}=${encodeURIComponent(value)}; Max-Age=31536000; Path=/; SameSite=Lax${secure}`;
};

const clearCookie = (name) => {
  document.cookie = `${name}=; Max-Age=0; Path=/; SameSite=Lax`;
};

export const formatCurrencyAmount = (amount, currency) => {
  if (!currency?.code) return "";
  const code = String(currency.code).toUpperCase();
  const decimals = currency.decimals ?? 2;
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency: code,
    currencyDisplay: code === "USD" ? "narrowSymbol" : "symbol",
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(Number(amount) || 0);
};

export function CurrencyProvider({ children }) {
  const [pricing, setPricing] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadPricing = useCallback(async (code) => {
    const response = await getPublicPricing(code || undefined);
    const data = response?.data;
    if (!data?.currency?.code) throw new Error("Pricing is currently unavailable");
    setPricing(data);
    writeCookie(COOKIE_NAME, data.currency.code);
    if (code) writeCookie(COOKIE_SOURCE, "manual");
    else if (!readCookie(COOKIE_SOURCE)) writeCookie(COOKIE_SOURCE, "automatic");
    setError("");
    return data;
  }, []);

  useEffect(() => {
    let active = true;
    const preferred = readCookie(COOKIE_NAME);
    getPublicPricing(preferred || undefined)
      .then((response) => {
        if (!active) return;
        const data = response?.data;
        if (!data?.currency?.code) throw new Error("Pricing is currently unavailable");
        setPricing(data);
        writeCookie(COOKIE_NAME, data.currency.code);
        if (!preferred) writeCookie(COOKIE_SOURCE, "automatic");
      })
      .catch((err) => { if (active) setError(err?.message || "Could not load regional prices"); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const selectCurrency = useCallback(async (code) => {
    setLoading(true);
    try {
      return await loadPricing(code);
    } catch (err) {
      setError(err?.message || "Could not change currency");
      throw err;
    } finally {
      setLoading(false);
    }
  }, [loadPricing]);

  const useMyLocation = useCallback(async () => {
    clearCookie(COOKIE_NAME);
    clearCookie(COOKIE_SOURCE);
    setLoading(true);
    try {
      return await loadPricing(null);
    } finally {
      setLoading(false);
    }
  }, [loadPricing]);

  const value = useMemo(() => ({
    pricing,
    currency: pricing?.currency || null,
    currencies: pricing?.currencies || [],
    loading,
    error,
    selectCurrency,
    useMyLocation,
    formatAmount: (amount, currency = pricing?.currency) => formatCurrencyAmount(amount, currency),
  }), [pricing, loading, error, selectCurrency, useMyLocation]);

  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>;
}

export const useCurrency = () => {
  const value = useContext(CurrencyContext);
  if (!value) throw new Error("useCurrency must be used inside CurrencyProvider");
  return value;
};
