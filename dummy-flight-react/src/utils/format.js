// Display helpers shared across the search + results UI.

export const airportLabel = (a) =>
  a ? `${a.code} · ${a.city || a.name || ""}`.trim() : "";

export const formatDuration = (minutes) => {
  if (minutes === null || minutes === undefined || Number.isNaN(minutes)) return "";
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h && m) return `${h}h ${m}m`;
  if (h) return `${h}h`;
  return `${m}m`;
};

export const stopsLabel = (stops) => {
  if (!stops) return "Non-stop";
  return `${stops} stop${stops > 1 ? "s" : ""}`;
};

// Flight-API times arrive as "YYYY-MM-DD HH:mm". Pull out a friendly time/date.
export const flightTime = (raw) => {
  if (!raw) return "";
  const match = String(raw).match(/(\d{2}:\d{2})/);
  return match ? match[1] : raw;
};

export const flightSegments = (flight) => {
  if (Array.isArray(flight?.segments) && flight.segments.length) return flight.segments;
  return [
    {
      departure: flight?.departure,
      arrival: flight?.arrival,
      durationMinutes: flight?.durationMinutes,
      stops: flight?.stops,
      legs: flight?.legs || [],
      layovers: flight?.layovers || [],
    },
  ];
};

export const isRoundTrip = (flight) => flightSegments(flight).length > 1;

export const flightDate = (raw) => {
  if (!raw) return "";
  const d = new Date(String(raw).replace(" ", "T"));
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
};
