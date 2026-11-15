export const CABIN_CLASSES = ["economy", "premium", "business", "first"];

export const buildFlightQuery = (criteria) => {
  const params = new URLSearchParams({
    tripType: criteria.tripType || "oneway",
    origin: criteria.origin || "",
    destination: criteria.destination || "",
    departureDate: criteria.departureDate || "",
    adults: String(criteria.adults ?? 1),
    children: String(criteria.children ?? 0),
    infants: String(criteria.infants ?? 0),
    cabinClass: criteria.cabinClass || "economy",
  });
  if (criteria.tripType === "round" && criteria.returnDate) {
    params.set("returnDate", criteria.returnDate);
  }
  if (criteria.nonstop) {
    params.set("nonstop", "true");
  }
  return params.toString();
};

export const readFlightQuery = (searchParams) => {
  const get = (key, fallback = "") => searchParams.get(key) ?? fallback;
  const cabin = get("cabinClass", "economy");
  return {
    tripType: get("tripType", "oneway"),
    origin: get("origin"),
    destination: get("destination"),
    departureDate: get("departureDate"),
    returnDate: get("returnDate", ""),
    adults: Number(get("adults", "1")) || 1,
    children: Number(get("children", "0")) || 0,
    infants: Number(get("infants", "0")) || 0,
    cabinClass: CABIN_CLASSES.includes(cabin) ? cabin : "economy",
    nonstop: get("nonstop") === "true",
  };
};

export const isValidCriteria = (criteria) =>
  Boolean(criteria.origin && criteria.destination && criteria.departureDate);
