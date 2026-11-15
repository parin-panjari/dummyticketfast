const Airport = require("../../models/flights/airport");
const countryTimeZone = require("countries-and-timezones");
const { success, error } = require("../../helper/ApiResponse");
const logger = require("../../config/logger");
const { callGoogleAPI, formatFlightData } = require("../../helper/googleAPI");
const { callBookingAPI, formatBookingFlightData } = require("../../helper/bookingAPI");
const { getActiveVendor } = require("../admin/vendors");
const searchCache = require("../../helper/searchCache");

const TRAVEL_CLASS = {
    economy: "economy",
    premium: "premium_economy",
    premium_economy: "premium_economy",
    business: "business",
    first: "first",
    1: "economy",
    2: "premium_economy",
    3: "business",
    4: "first",
};

const CABIN_BOOKING = {
    economy: "ECONOMY",
    premium: "PREMIUM_ECONOMY",
    premium_economy: "PREMIUM_ECONOMY",
    business: "BUSINESS",
    first: "FIRST",
};

const resolveTravelClass = (cabin) => TRAVEL_CLASS[String(cabin || "").toLowerCase()] || "economy";

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const providerError = (message, clientStatus) => {
    const err = new Error(message);
    err.clientStatus = clientStatus;
    return err;
};

const searchAirport = async (req, res) => {
    try {
        const rawQuery = (
            req.query.query ||
            req.query.keyword ||
            req.query.search ||
            req.query.q ||
            req.query.term ||
            ""
        ).trim();

        const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 50);
        if (!rawQuery) {
            const popularCodes = ["DEL", "BOM", "BLR", "DXB", "LHR", "JFK", "SIN", "BKK", "SYD", "CDG"];
            const defaultAirports = await Airport.find({ code: { $in: popularCodes } })
                .limit(limit)
                .lean();
            return success(res, defaultAirports, "Popular airports fetched successfully", 200, {
                total: defaultAirports.length,
                query: "",
            });
        }
        let searchData = new RegExp(rawQuery, 'i');
        let airportDataFromDB = await Airport.find({
            $or: [
                { code: { $regex: searchData } },
                { name: { $regex: searchData } },
                { citycode: { $regex: searchData } },
                { city: { $regex: searchData } },
                { country: { $regex: searchData } },
                { countrycode: { $regex: searchData } },
            ]
        }, { _id: 0, __v: 0 }).limit(limit).lean();
        return success(res, airportDataFromDB, "Airports fetched successfully", 200, {
            total: airportDataFromDB.length,
            query: rawQuery,
        });
    } catch (err) {
        logger.error("Error in searchAirport:", err);
        return error(res, "Failed to search airports", 500, err.message);
    }
};

const getFamousAirports = async (req, res) => {
    try {
        let { timeZone } = req.body;
        const country = countryTimeZone.getCountryForTimezone(timeZone);
        let serachCountry = country?.id || 'AE';
        let airportDataFromDB = await Airport.find({
            countrycode: serachCountry
        }, { _id: 0, __v: 0 }).limit(10).lean();
        return success(res, airportDataFromDB, "Airports fetched successfully", 200, {
            total: airportDataFromDB.length,
            query: serachCountry,
        });
    } catch (err) {
        logger.error("Error in getFamousAirports:", err);
        return error(res, "Failed to fetch famous airports", 500, err.message);
    }
}

const searchGoogle = async (q) => {
    const params = new URLSearchParams({
        departure_id: String(q.origin || "").toUpperCase(),
        arrival_id: String(q.destination || "").toUpperCase(),
        outbound_date: q.departureDate || "",
        adults: String(q.adults || 1),
        children: String(q.children || 0),
        infant_on_lap: String(q.infants || 0),
        travel_class: String(q.travelClass || "economy").toUpperCase(),
        show_hidden: "0",
        currency: "INR",
        language_code: "en-GB",
        country_code: "IN",
        search_type: "best",
    });
    if (q.returnDate) params.set("return_date", q.returnDate);
    const endPoint = `api/v1/searchFlights?${params.toString()}`;

    const maxAttempts = 5;
    const isTransient = (status) => !status || status >= 500 || status === 429;
    let data = null;

    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
        try {
            const response = await callGoogleAPI(endPoint);
            if (response?.status === false) {
                const providerMessage = typeof response?.message === "string"
                    ? response.message
                    : response?.message?.message || response?.message?.description || response?.error?.message;
                const providerCode = response?.code || response?.message?.code || response?.error?.code;
                const safeProviderResponse = JSON.stringify(response, (key, value) =>
                    /key|token|secret|authorization/i.test(key) ? "[REDACTED]" : value
                )?.slice(0, 1200);
                logger.error("Google Flights2 rejected search", {
                    code: providerCode || null,
                    message: providerMessage || "Provider returned status=false",
                    response: safeProviderResponse || null,
                });
                throw providerError("Google Flights2 rejected the search request. Check backend logs for the provider error.", 502);
            }
            const bodyStatus = Number(response?.status) || 200;
            if (bodyStatus >= 400 && !isTransient(bodyStatus)) {
                throw providerError(response?.description || "Invalid flight search request", 400);
            }
            if (bodyStatus >= 400) {
                if (attempt < maxAttempts) { await sleep(600); continue; }
                break;
            }
            data = response;
            break;
        } catch (callErr) {
            if (callErr.clientStatus) throw callErr;
            const httpStatus = callErr?.response?.status;
            if (httpStatus && !isTransient(httpStatus)) {
                throw providerError(callErr?.response?.data?.description || "Invalid flight search request", 400);
            }
            if (attempt < maxAttempts) { await sleep(600); continue; }
        }
    }

    if (!data) {
        throw providerError("Flight provider is busy right now. Please try again.", 503);
    }

    const itineraries = data?.data?.itineraries || data?.data || {};
    const best = Array.isArray(itineraries?.topFlights)
        ? itineraries.topFlights
        : Array.isArray(itineraries?.best_flights)
            ? itineraries.best_flights
            : [];
    const other = Array.isArray(itineraries?.otherFlights)
        ? itineraries.otherFlights
        : Array.isArray(itineraries?.other_flights)
            ? itineraries.other_flights
            : [];
    return formatFlightData([...best, ...other]);
};

const searchBooking = async (q) => {
    const cabin = CABIN_BOOKING[String(q.cabinClass || "").toLowerCase()] || "ECONOMY";
    const params = new URLSearchParams({
        fromId: `${q.origin}.AIRPORT`,
        toId: `${q.destination}.AIRPORT`,
        departDate: q.departureDate,
        pageNo: "1",
        adults: String(q.adults || 1),
        sort: "BEST",
        cabinClass: cabin,
        currency_code: "USD",
    });
    if (q.returnDate) params.set("returnDate", q.returnDate);

    const childAges = [];
    for (let i = 0; i < (Number(q.children) || 0); i += 1) childAges.push("10");
    for (let i = 0; i < (Number(q.infants) || 0); i += 1) childAges.push("1");
    if (childAges.length) params.set("children", childAges.join(","));

    const maxAttempts = 3;
    let body = null;

    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
        try {
            body = await callBookingAPI(params.toString());
            break;
        } catch (callErr) {
            const httpStatus = callErr?.response?.status;
            if (httpStatus && httpStatus >= 400 && httpStatus < 500 && httpStatus !== 429) {
                throw providerError("Invalid flight search request", 400);
            }
            if (attempt < maxAttempts) { await sleep(600); continue; }
        }
    }

    if (!body) {
        throw providerError("Flight provider is busy right now. Please try again.", 503);
    }

    const offers = Array.isArray(body?.data?.flightOffers) ? body.data.flightOffers : [];
    return formatBookingFlightData(offers);
};

const searchFlights = async (req, res) => {
    const {
        origin, destination, departureDate, returnDate, adults, children, infants, cabinClass
    } = req.body;
    try {
        const travelClass = resolveTravelClass(cabinClass);
        const vendor = await getActiveVendor();

        const cacheKey = [
            vendor,
            String(origin || "").toUpperCase(),
            String(destination || "").toUpperCase(),
            departureDate || "",
            returnDate || "",
            adults ?? 1,
            children ?? 0,
            infants ?? 0,
            travelClass,
        ].join("|");

        const cached = searchCache.get(cacheKey);
        if (cached) {
            return success(res, cached, "Flights fetched successfully", 200, { cached: true, vendor });
        }

        const q = { origin, destination, departureDate, returnDate, adults, children, infants, travelClass, cabinClass };

        let formatted;
        try {
            formatted = vendor === "bookingcom" ? await searchBooking(q) : await searchGoogle(q);
        } catch (providerErr) {
            if (providerErr.clientStatus) {
                return error(res, providerErr.message, providerErr.clientStatus);
            }
            throw providerErr;
        }

        if (!formatted || formatted.length === 0) {
            return error(res, "No flights found for this route and date.", 404);
        }

        searchCache.set(cacheKey, formatted);
        return success(res, formatted, "Flights fetched successfully", 200, { cached: false, vendor });
    } catch (err) {
        logger.error("Error in searchFlights:", err);
        return error(res, "Failed to search flights", 500, err.message);
    }
}


module.exports = {
    searchAirport,
    getFamousAirports,
    searchFlights
};
