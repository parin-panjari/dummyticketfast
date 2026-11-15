import React from "react";
import { useNavigate } from "react-router-dom";
import { buildFlightQuery } from "../flightParams";

export const getUpcomingDate = (daysAhead = 7) => {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  return d.toISOString().split("T")[0];
};

export const FAMOUS_AIRLINES = [
  {
    code: "EK",
    name: "Emirates",
    country: "United Arab Emirates",
    hub: "Dubai (DXB)",
    logo: "https://images.kiwi.com/airlines/64/EK.png",
    fallbackBg: "bg-red-700 text-white",
    primaryRoute: {
      from: "DXB",
      to: "LHR",
      label: "Dubai to London",
    },
    popularRoutes: [
      { from: "DXB", to: "LHR", label: "DXB → LHR" },
      { from: "JFK", to: "DXB", label: "JFK → DXB" },
      { from: "DXB", to: "SIN", label: "DXB → SIN" },
    ],
  },
  {
    code: "QR",
    name: "Qatar Airways",
    country: "Qatar",
    hub: "Doha (DOH)",
    logo: "https://images.kiwi.com/airlines/64/QR.png",
    fallbackBg: "bg-purple-900 text-white",
    primaryRoute: {
      from: "DOH",
      to: "LHR",
      label: "Doha to London",
    },
    popularRoutes: [
      { from: "DOH", to: "LHR", label: "DOH → LHR" },
      { from: "DOH", to: "CDG", label: "DOH → CDG" },
      { from: "JFK", to: "DOH", label: "JFK → DOH" },
    ],
  },
  {
    code: "SQ",
    name: "Singapore Airlines",
    country: "Singapore",
    hub: "Singapore (SIN)",
    logo: "https://images.kiwi.com/airlines/64/SQ.png",
    fallbackBg: "bg-blue-900 text-white",
    primaryRoute: {
      from: "SIN",
      to: "HND",
      label: "Singapore to Tokyo",
    },
    popularRoutes: [
      { from: "SIN", to: "HND", label: "SIN → HND" },
      { from: "SIN", to: "SYD", label: "SIN → SYD" },
      { from: "LHR", to: "SIN", label: "LHR → SIN" },
    ],
  },
  {
    code: "6E",
    name: "IndiGo",
    country: "India",
    hub: "Delhi / Mumbai (DEL/BOM)",
    logo: "https://images.kiwi.com/airlines/64/6E.png",
    fallbackBg: "bg-blue-800 text-white",
    primaryRoute: {
      from: "DEL",
      to: "DXB",
      label: "Delhi to Dubai",
    },
    popularRoutes: [
      { from: "DEL", to: "DXB", label: "DEL → DXB" },
      { from: "BOM", to: "SIN", label: "BOM → SIN" },
      { from: "DEL", to: "BKK", label: "DEL → BKK" },
    ],
  },
];

export default function FamousAirlinesSection() {
  const navigate = useNavigate();

  const handleSearch = (fromCode, toCode, airlineCode) => {
    const departureDate = getUpcomingDate(7);
    const query = buildFlightQuery({
      tripType: "oneway",
      origin: fromCode,
      destination: toCode,
      departureDate,
      adults: 1,
      children: 0,
      infants: 0,
      cabinClass: "economy",
      nonstop: false,
    });
    navigate(`/flights/results?${query}&airline=${encodeURIComponent(airlineCode)}`);
  };

  return (
    <section className="relative z-10 py-12 bg-white">
      <div className="container-px">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <span className="eyebrow inline-flex items-center gap-1.5 font-bold">
              <svg viewBox="0 0 24 24" className="h-4 w-4 text-blue-600" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5L21 16z" />
              </svg>
              AIRLINE SEARCH SHORTCUTS
            </span>
            <h2 className="mt-2 text-2xl font-extrabold text-slate-900 tracking-tight sm:text-3xl">
              Search example routes by airline
            </h2>
            <p className="mt-1 text-sm text-slate-500 max-w-2xl">
              Choose an airline and example route to search available flight options. Airline names and logos identify carriers in search data; DummyTicketFast is not an airline representative.
            </p>
          </div>
        </div>

        {/* Airline Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {FAMOUS_AIRLINES.map((airline) => (
            <div
              key={airline.code}
              className="group relative flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-5 shadow-xs hover:border-blue-500 hover:shadow-md transition-all duration-200"
            >
              <div>
                {/* Header: Logo and Name */}
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="flex items-center gap-3">
                    <div className="h-11 w-11 shrink-0 rounded-lg border border-slate-100 bg-slate-50 p-1 flex items-center justify-center overflow-hidden">
                      <img
                        src={airline.logo}
                        alt={airline.name}
                        className="h-full w-full object-contain"
                        onError={(e) => {
                          e.currentTarget.style.display = "none";
                          if (e.currentTarget.nextSibling) {
                            e.currentTarget.nextSibling.style.display = "flex";
                          }
                        }}
                      />
                      <span
                        className={`h-full w-full items-center justify-center text-xs font-bold rounded ${airline.fallbackBg}`}
                        style={{ display: "none" }}
                      >
                        {airline.code}
                      </span>
                    </div>

                    <div>
                      <h3 className="text-sm font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                        {airline.name}
                      </h3>
                      <p className="text-[11px] text-slate-400">{airline.country}</p>
                    </div>
                  </div>

                </div>

                {/* Tag & Hub */}
                <div className="space-y-1 mb-4">
                  <span className="inline-block rounded bg-blue-50/80 px-2 py-0.5 text-[11px] font-semibold text-blue-700">
                    Example routes
                  </span>
                  <p className="text-[11px] text-slate-500 truncate" title={`Hub: ${airline.hub}`}>
                    Hub: <span className="font-medium text-slate-700">{airline.hub}</span>
                  </p>
                </div>

                {/* Popular Routes list with click-to-search */}
                <div className="mb-4 pt-3 border-t border-slate-100">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                    Popular Routes
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {airline.popularRoutes.map((r, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => handleSearch(r.from, r.to, airline.code)}
                        title={`Search ${airline.name} flight ${r.label}`}
                        className="inline-flex items-center gap-1 rounded border border-slate-200 bg-slate-50 hover:bg-blue-50 hover:border-blue-300 hover:text-blue-700 px-2 py-1 text-[11px] font-medium text-slate-700 transition cursor-pointer"
                      >
                        <svg viewBox="0 0 24 24" className="h-2.5 w-2.5 text-blue-500" fill="currentColor">
                          <path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5L21 16z" />
                        </svg>
                        <span>{r.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Main Search Action Button */}
              <button
                type="button"
                onClick={() =>
                  handleSearch(
                    airline.primaryRoute.from,
                    airline.primaryRoute.to,
                    airline.code
                  )
                }
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white text-xs font-bold py-2.5 px-3 shadow-2xs transition cursor-pointer"
              >
                <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="7" />
                  <path d="M21 21l-4-4" />
                </svg>
                <span>Search {airline.name}</span>
              </button>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
