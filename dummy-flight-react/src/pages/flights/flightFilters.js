export const defaultFilters = {
  stops: [],
  buckets: [],
  airlines: [],
  maxDuration: null,
};

export const STOP_LABELS = [
  { value: "0", label: "Non Stop" },
  { value: "1", label: "1 Stop" },
  { value: "2", label: "2 Stop" },
  { value: "3+", label: "3+ Stop" },
];

export const DEPARTURE_BUCKETS = [
  { value: "early", label: "Before 6AM" },
  { value: "morning", label: "6AM - 12PM" },
  { value: "afternoon", label: "12PM - 6PM" },
  { value: "evening", label: "After 6PM" },
];

const stopCategory = (stops) => {
  const n = Number(stops) || 0;
  if (n <= 0) return "0";
  if (n === 1) return "1";
  if (n === 2) return "2";
  return "3+";
};

const departureHour = (flight) => {
  const t = flight?.departure?.time;
  if (!t) return null;
  const part = String(t).split(" ")[1] || String(t).split("T")[1] || "";
  const h = Number(part.split(":")[0]);
  return Number.isFinite(h) ? h : null;
};

const departureBucket = (flight) => {
  const h = departureHour(flight);
  if (h == null) return null;
  if (h < 6) return "early";
  if (h < 12) return "morning";
  if (h < 18) return "afternoon";
  return "evening";
};

export const deriveFilterOptions = (flights) => {
  const durations = flights.map((f) => f.durationMinutes).filter((d) => typeof d === "number");

  const airlineMap = new Map();
  flights.forEach((f) => {
    const key = f.airlineCode || f.airline;
    if (!key) return;
    if (!airlineMap.has(key)) {
      airlineMap.set(key, {
        code: f.airlineCode || key,
        name: f.airline || key,
        logo: f.airlineLogo || null,
      });
    }
  });

  const stopsPresent = new Set(flights.map((f) => stopCategory(f.stops)));

  return {
    durationMin: durations.length ? Math.min(...durations) : 0,
    durationMax: durations.length ? Math.max(...durations) : 0,
    airlines: Array.from(airlineMap.values()).sort((a, b) => a.name.localeCompare(b.name)),
    stops: STOP_LABELS.filter((s) => stopsPresent.has(s.value)),
  };
};

export const applyFlightFilters = (flights, filters) =>
  flights.filter((f) => {
    if (filters.stops.length && !filters.stops.includes(stopCategory(f.stops))) return false;
    if (filters.buckets.length) {
      const bucket = departureBucket(f);
      if (!bucket || !filters.buckets.includes(bucket)) return false;
    }
    if (filters.airlines.length && !filters.airlines.includes(f.airlineCode)) return false;
    if (
      filters.maxDuration != null &&
      typeof f.durationMinutes === "number" &&
      f.durationMinutes > filters.maxDuration
    ) {
      return false;
    }
    return true;
  });
