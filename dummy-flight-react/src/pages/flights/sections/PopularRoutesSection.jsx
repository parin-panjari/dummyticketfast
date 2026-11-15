import React from "react";
import { useNavigate } from "react-router-dom";
import { buildFlightQuery } from "../flightParams";
import { getUpcomingDate } from "./FamousAirlinesSection";

const POPULAR_ROUTES = [
  {
    fromCity: "London",
    fromCode: "LHR",
    fromAirport: "Heathrow Airport",
    toCity: "Dubai",
    toCode: "DXB",
    toAirport: "Dubai Int'l Airport",
  },
  {
    fromCity: "New York",
    fromCode: "JFK",
    fromAirport: "John F. Kennedy",
    toCity: "Paris",
    toCode: "CDG",
    toAirport: "Charles de Gaulle",
  },
  {
    fromCity: "Delhi",
    fromCode: "DEL",
    fromAirport: "Indira Gandhi Int'l",
    toCity: "Dubai",
    toCode: "DXB",
    toAirport: "Dubai Int'l Airport",
  },
];

export default function PopularRoutesSection() {
  const navigate = useNavigate();

  const handleRouteClick = (fromCode, toCode) => {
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
    navigate(`/flights/results?${query}`);
  };

  return (
    <section className="py-12 border-t border-slate-100 bg-slate-50/70">
      <div className="container-px">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <span className="eyebrow inline-flex items-center gap-1.5 font-bold">
            <svg viewBox="0 0 24 24" className="h-4 w-4 text-blue-600" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <line x1="2" y1="12" x2="22" y2="12" />
              <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
            </svg>
            FLIGHT SEARCH
          </span>
          <h2 className="mt-2 text-2xl font-extrabold text-slate-900 tracking-tight sm:text-3xl">
            Example routes to search
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Select an example route to start a search. We use a sample departure date and standard passenger settings that you can change in the search form.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {POPULAR_ROUTES.map((route, idx) => (
            <div
              key={idx}
              onClick={() => handleRouteClick(route.fromCode, route.toCode)}
              className="group cursor-pointer rounded-lg border border-slate-200 bg-white p-5 shadow-xs hover:border-blue-500 hover:shadow-md transition-all duration-200 flex flex-col justify-between"
            >
              <div>
                {/* Tag & Visa type */}
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="rounded bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700">
                    Example route
                  </span>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Search
                  </span>
                </div>

                {/* Cities & Airport Codes */}
                <div className="flex items-center justify-between gap-3 py-2">
                  <div>
                    <p className="text-xl font-extrabold text-slate-900">{route.fromCode}</p>
                    <p className="text-sm font-semibold text-slate-700">{route.fromCity}</p>
                    <p className="text-[11px] text-slate-400 truncate max-w-[110px]">{route.fromAirport}</p>
                  </div>

                  <div className="flex flex-1 flex-col items-center px-2">
                    <span className="text-[11px] text-slate-400 font-medium mb-1">Flight options</span>
                    <div className="flex w-full items-center gap-1">
                      <span className="h-1.5 w-1.5 rounded-full border border-blue-500 bg-white" />
                      <span className="h-px flex-1 bg-slate-200 group-hover:bg-blue-300 transition-colors" />
                      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 text-blue-600 shrink-0" fill="currentColor">
                        <path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5L21 16z" />
                      </svg>
                      <span className="h-px flex-1 bg-slate-200 group-hover:bg-blue-300 transition-colors" />
                      <span className="h-1.5 w-1.5 rounded-full border border-blue-500 bg-white" />
                    </div>
                  </div>

                  <div className="text-right">
                    <p className="text-xl font-extrabold text-slate-900">{route.toCode}</p>
                    <p className="text-sm font-semibold text-slate-700">{route.toCity}</p>
                    <p className="text-[11px] text-slate-400 truncate max-w-[110px]">{route.toAirport}</p>
                  </div>
                </div>

                {/* Carriers */}
                <p className="mt-3 text-xs text-slate-500 pt-2 border-t border-slate-100 truncate">
                  Carriers: <strong className="font-medium text-slate-700">{route.carriers}</strong>
                </p>
              </div>

              {/* Action */}
              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="font-semibold text-blue-600 group-hover:text-blue-700 transition">
                  Search live flights →
                </span>
                <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                  Daily flights
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
