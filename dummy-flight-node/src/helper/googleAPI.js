const axios = require("axios");
const config = require("./../config/index.js")

const callGoogleAPI = async (endPoint, method = "GET", data = null) => {
    try {
        const url = `${config.GOOGLE_FLIGHT_API_URL}${endPoint}`;
        const headers = {
            "x-rapidapi-key": config.GOOGLE_FLIGHT_API_KEY,
            "x-rapidapi-host": config.GOOGLE_FLIGHT_API_HOST,
        };
        const response = await axios({
            method,
            url,
            headers,
            data
        });
        return response.data;
    } catch (error) {
        // Do not log the Axios error object: it contains request headers, including
        // the RapidAPI key. Log only the HTTP status and non-sensitive error text.
        const details = error?.response?.data;
        console.error("Google Flights2 request failed", {
            httpStatus: error?.response?.status || null,
            code: details?.code || details?.error?.code || null,
            message: details?.message || details?.description || details?.error?.message || error?.message || "Request failed",
        });
        throw error;
    }
}

const formatFlightData = (flightData) => {
    return flightData?.map((flight, index) => {
        const rawLegs = Array.isArray(flight.legs)
            ? flight.legs
            : Array.isArray(flight.flights)
                ? flight.flights
                : [];
        const airportDetails = (airport) => airport ? ({
            code: airport.code ?? airport.airport_code ?? null,
            name: airport.name ?? airport.airport_name ?? null,
            time: airport.time ?? null,
        }) : null;

        const legs = rawLegs.map((leg, legIndex) => ({
            legNumber: legIndex + 1,
            airline: leg.airline ?? null,
            airlineCode: leg.airline_code ?? String(leg.flight_number || "").split(/\s+/)[0] ?? null,
            airlineLogo: leg.airline_logo ?? null,
            flightNumber: leg.flight_number ?? null,
            aircraft: leg.airplane ?? leg.aircraft ?? null,
            travelClass: leg.travel_class ?? flight.travel_class ?? null,
            legroom: leg.legroom ?? null,
            durationMinutes: leg.duration?.raw ?? leg.duration_minutes ?? leg.duration ?? null,
            overnight: leg.overnight ?? false,
            departure: airportDetails(leg.departure_airport ?? leg.departure),
            arrival: airportDetails(leg.arrival_airport ?? leg.arrival),
        }));

        const firstLeg = legs[0] ?? null;
        const lastLeg = legs[legs.length - 1] ?? null;

        return {
            id: `flight-${index + 1}`,

            airline: firstLeg?.airline ?? null,
            airlineCode: firstLeg?.airlineCode ?? null,
            airlineLogo: firstLeg?.airlineLogo ?? null,

            departure: firstLeg?.departure ?? null,
            arrival: lastLeg?.arrival ?? null,

            durationMinutes: flight.total_duration ?? flight.duration?.raw ?? flight.duration ?? null,
            // The provider's top-level stops value can be stale for multi-leg
            // results; derive connections from the returned flight legs.
            stops: legs.length ? Math.max(0, legs.length - 1) : Number(flight.stops) || 0,
            price: flight.price ?? null,
            currency: flight.currency ?? "INR",

            travelClass: firstLeg?.travelClass ?? null,
            cabinClass: firstLeg?.travelClass ?? null,

            legs,

            layovers: (flight.layovers || []).map((layover, layoverIndex) => ({
                layoverNumber: layoverIndex + 1,
                airportCode: layover.airport_code ?? null,
                airportName: layover.airport_name ?? layover.name ?? null,
                durationMinutes: layover.duration ?? layover.duration_minutes ?? null,
                overnight: layover.overnight ?? false,
            })),

            carbonEmissions: flight.carbon_emissions
                ? {
                    flightGrams: flight.carbon_emissions.this_flight_grams ?? flight.carbon_emissions.CO2e ?? null,
                    typicalGrams: flight.carbon_emissions.typical_for_route_grams ?? flight.carbon_emissions.typical_for_this_route ?? null,
                    differencePercent: flight.carbon_emissions.difference_percent ?? null,
                }
                : null,
        };
    });
}

module.exports = { callGoogleAPI, formatFlightData };
