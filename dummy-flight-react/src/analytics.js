const TRACKED_EVENTS = new Set([
  "page_view",
  "view_guide",
  "search_flights",
  "view_search_results",
  "select_flight",
  "begin_checkout",
  "purchase",
]);

// Deliberately allowlist analytics fields. Never pass arbitrary form, URL, booking,
// passenger, contact, flight-route, or payment-provider data to the data layer.
const EVENT_FIELDS = {
  page_view: ["page_location", "page_path", "page_title"],
  view_guide: ["page_location", "guide_slug", "guide_title"],
  search_flights: ["page_location", "trip_type", "currency"],
  view_search_results: ["page_location", "result_count", "currency"],
  select_flight: ["page_location", "currency"],
  begin_checkout: ["page_location", "currency"],
  purchase: ["page_location", "transaction_id", "value", "currency"],
};

const STATIC_PATHS = new Set([
  "/", "/guides", "/guides/schengen-visa-flight-requirements",
  "/guides/uk-visa-flight-requirements", "/guides/us-visa-flight-requirements",
  "/guides/canada-visa-flight-requirements", "/guides/proof-of-onward-travel",
  "/guides/flight-itinerary-vs-airline-ticket", "/guides/what-is-airline-pnr",
  "/about-us", "/contact-us", "/refund-policy", "/terms-and-conditions", "/privacy-policy",
  "/flights", "/flights/results", "/flights/checkout", "/verify-booking",
  "/booking/verify", "/my-bookings", "/admin/login", "/admin", "/admin/bookings",
  "/admin/users", "/admin/payments", "/admin/currency", "/admin/vendors", "/admin/audit",
]);

function currentSafePageLocation() {
  if (typeof window === "undefined" || !window.location?.origin) return undefined;
  return `${window.location.origin}${sanitizeAnalyticsPath(window.location.pathname)}`;
}

export function trackAnalyticsEvent(eventName, values = {}) {
  if (typeof window === "undefined" || !TRACKED_EVENTS.has(eventName)) return false;

  const event = { event: eventName, page_location: currentSafePageLocation() };
  for (const field of EVENT_FIELDS[eventName]) {
    const value = values[field];
    if (value === undefined || value === null) continue;
    if (field === "value" || field === "result_count") {
      const number = Number(value);
      if (!Number.isFinite(number) || number < 0) continue;
      event[field] = number;
    } else if (typeof value === "string" && value.length <= 180) {
      event[field] = value;
    }
  }

  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push(event);
  return true;
}

export function trackAnalyticsEventOnce(eventName, values, dedupeKey) {
  if (typeof window === "undefined" || !dedupeKey) return false;
  const key = `dtf_analytics_${dedupeKey}`;
  window.__dtfTrackedAnalyticsKeys = window.__dtfTrackedAnalyticsKeys || new Set();
  if (window.__dtfTrackedAnalyticsKeys.has(key)) return false;
  let alreadyTracked = false;
  let storage = null;
  try {
    storage = window.localStorage;
    alreadyTracked = Boolean(storage.getItem(key));
  } catch {
    try {
      storage = window.sessionStorage;
      alreadyTracked = Boolean(storage.getItem(key));
    } catch {
      // Fall back to this-page memory if browser storage is disabled.
    }
  }
  if (alreadyTracked) return false;
  window.__dtfTrackedAnalyticsKeys.add(key);
  const pushed = trackAnalyticsEvent(eventName, values);
  if (!pushed) return false;
  try {
    if (!storage) throw new Error("Persistent event storage unavailable");
    storage.setItem(key, "1");
  } catch {
    try {
      window.sessionStorage.setItem(key, "1");
    } catch {
      // The event is still protected against duplicates during this page visit.
    }
  }
  return true;
}

export function sanitizeAnalyticsPath(pathname = "/") {
  const path = (pathname || "/").replace(/\/+$/, "") || "/";
  if (STATIC_PATHS.has(path)) return path;
  if (/^\/flights\/booking\/[^/]+$/i.test(path)) return "/flights/booking/:identifier";
  if (/^\/booking\/(?!verify$)[^/]+$/i.test(path)) return "/booking/:identifier";
  if (/^\/flights\/checkout\/[^/]+$/i.test(path)) return "/flights/checkout/:reviewId";
  if (/^\/admin\/users\/[^/]+$/i.test(path)) return "/admin/users/:id";
  return "/not-found";
}
