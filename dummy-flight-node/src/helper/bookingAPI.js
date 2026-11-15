const axios = require("axios");
const config = require("./../config/index.js");

const callBookingAPI = async (query) => {
  try {
    const url = `${config.booking.url}flights/searchFlights?${query}`;
    const response = await axios({
      method: "GET",
      url,
      headers: {
        "x-rapidapi-key": config.booking.key,
        "x-rapidapi-host": config.booking.host,
      },
    });
    return response.data;
  } catch (error) {
    console.error("Error calling Booking API:", error?.message);
    throw error;
  }
};

const toStdTime = (iso) => {
  if (!iso) return null;
  return String(iso).replace("T", " ").slice(0, 16);
};

const dateOnly = (iso) => String(iso || "").slice(0, 10);

const titleCase = (s) =>
  s ? String(s).charAt(0).toUpperCase() + String(s).slice(1).toLowerCase() : s;

const minutesFromSeconds = (sec) =>
  typeof sec === "number" ? Math.round(sec / 60) : null;

const mapLeg = (leg, index) => {
  const carrier = (leg.carriersData && leg.carriersData[0]) || {};
  const marketing = leg.flightInfo?.carrierInfo?.marketingCarrier || carrier.code || "";
  const depAirport = leg.departureAirport || {};
  const arrAirport = leg.arrivalAirport || {};
  return {
    legNumber: index + 1,
    airline: carrier.name ?? null,
    airlineCode: carrier.code ?? marketing ?? null,
    airlineLogo: carrier.logo ?? null,
    flightNumber: leg.flightInfo?.flightNumber
      ? `${marketing} ${leg.flightInfo.flightNumber}`.trim()
      : null,
    aircraft: leg.flightInfo?.planeType || null,
    travelClass: titleCase(leg.cabinClass || ""),
    legroom: null,
    durationMinutes: minutesFromSeconds(leg.totalTime),
    overnight: dateOnly(leg.arrivalTime) > dateOnly(leg.departureTime),
    departure: {
      code: depAirport.code ?? null,
      name: depAirport.name ?? null,
      time: toStdTime(leg.departureTime),
    },
    arrival: {
      code: arrAirport.code ?? null,
      name: arrAirport.name ?? null,
      time: toStdTime(leg.arrivalTime),
    },
  };
};

const mapSegment = (segment) => {
  const rawLegs = Array.isArray(segment.legs) ? segment.legs : [];
  const legs = rawLegs.map(mapLeg);
  const firstLeg = legs[0] ?? null;
  const lastLeg = legs[legs.length - 1] ?? null;

  const layovers = [];
  for (let i = 0; i < rawLegs.length - 1; i += 1) {
    const current = rawLegs[i];
    const next = rawLegs[i + 1];
    const arr = current.arrivalAirport || {};
    const gapMs = new Date(next.departureTime) - new Date(current.arrivalTime);
    layovers.push({
      layoverNumber: i + 1,
      airportCode: arr.code ?? null,
      airportName: arr.name ?? null,
      durationMinutes: Number.isFinite(gapMs) ? Math.max(0, Math.round(gapMs / 60000)) : null,
      overnight: false,
    });
  }

  const totalDuration =
    minutesFromSeconds(segment.totalTime) ??
    legs.reduce((sum, l) => sum + (l.durationMinutes || 0), 0);

  return {
    departure: firstLeg?.departure ?? {
      code: segment.departureAirport?.code ?? null,
      name: segment.departureAirport?.name ?? null,
      time: toStdTime(segment.departureTime),
    },
    arrival: lastLeg?.arrival ?? {
      code: segment.arrivalAirport?.code ?? null,
      name: segment.arrivalAirport?.name ?? null,
      time: toStdTime(segment.arrivalTime),
    },
    durationMinutes: totalDuration,
    stops: Math.max(0, rawLegs.length - 1),
    legs,
    layovers,
  };
};

const formatBookingFlightData = (flightOffers) => {
  return (flightOffers || []).map((offer, index) => {
    const segments = (Array.isArray(offer.segments) ? offer.segments : []).map(mapSegment);
    const outbound = segments[0] || {};
    const firstLeg = (outbound.legs && outbound.legs[0]) || {};

    return {
      id: `flight-${index + 1}`,
      airline: firstLeg.airline ?? null,
      airlineCode: firstLeg.airlineCode ?? null,
      airlineLogo: firstLeg.airlineLogo ?? null,
      departure: outbound.departure ?? null,
      arrival: outbound.arrival ?? null,
      durationMinutes: outbound.durationMinutes ?? null,
      stops: outbound.stops ?? 0,
      travelClass: firstLeg.travelClass ?? null,
      cabinClass: firstLeg.travelClass ?? null,
      legs: outbound.legs ?? [],
      layovers: outbound.layovers ?? [],
      segments,
      tripType: offer.tripType === "ROUNDTRIP" ? "round" : "oneway",
    };
  });
};

module.exports = { callBookingAPI, formatBookingFlightData };
