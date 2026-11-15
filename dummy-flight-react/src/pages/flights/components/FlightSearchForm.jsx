import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import AirportAutocomplete from "./AirportAutocomplete";
import PassengerSelector from "./PassengerSelector";
import DatePicker from "./DatePicker";
import { buildFlightQuery } from "../flightParams";
import { useCurrency } from "@context/CurrencyContext";
import { trackAnalyticsEvent } from "../../../analytics";

export default function FlightSearchForm({ initial, isSearching = false, onSearch, variant = "default" }) {
  const navigate = useNavigate();
  const { currency } = useCurrency();

  const [tripType, setTripType] = useState(initial?.tripType || "round");
  const [nonstopOnly, setNonstopOnly] = useState(false);
  const [from, setFrom] = useState(initial?.from || null);
  const [to, setTo] = useState(initial?.to || null);
  const [date, setDate] = useState(initial?.date || "");
  const [returnDate, setReturnDate] = useState(initial?.returnDate || "");
  const [pax, setPax] = useState(initial?.pax || { adults: 1, children: 0, infants: 0 });
  const [cabin, setCabin] = useState(initial?.cabin || "economy");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Sync state with incoming initial props
  useEffect(() => {
    if (initial) {
      if (initial.from !== undefined) setFrom(initial.from);
      if (initial.to !== undefined) setTo(initial.to);
      if (initial.date !== undefined) setDate(initial.date);
      if (initial.returnDate !== undefined) setReturnDate(initial.returnDate);
      if (initial.tripType !== undefined) setTripType(initial.tripType);
      if (initial.pax !== undefined) setPax(initial.pax);
      if (initial.cabin !== undefined) setCabin(initial.cabin);
    }
  }, [
    initial?.from?.code,
    initial?.to?.code,
    initial?.date,
    initial?.returnDate,
    initial?.tripType,
  ]);

  // Reset submitting when isSearching finishes
  useEffect(() => {
    if (!isSearching) {
      setSubmitting(false);
    }
  }, [isSearching]);

  // Safety timer so button never stays stuck indefinitely
  useEffect(() => {
    let t;
    if (submitting) {
      t = setTimeout(() => setSubmitting(false), 2500);
    }
    return () => clearTimeout(t);
  }, [submitting]);

  const today = new Date().toISOString().split("T")[0];

  const swap = () => {
    setFrom(to);
    setTo(from);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");

    if (!from || !to || !date) {
      setError("Please choose origin, destination and travel date.");
      return;
    }
    if (from.code === to.code) {
      setError("Origin and destination must be different.");
      return;
    }
    if (tripType === "round" && !returnDate) {
      setError("Please select a return date.");
      return;
    }

    const query = buildFlightQuery({
      tripType,
      origin: from.code,
      destination: to.code,
      departureDate: date,
      returnDate: tripType === "round" ? returnDate : "",
      adults: pax.adults,
      children: pax.children,
      infants: pax.infants,
      cabinClass: cabin,
      nonstop: nonstopOnly,
    });

    setSubmitting(true);
    trackAnalyticsEvent("search_flights", {
      trip_type: tripType === "round" ? "round_trip" : "one_way",
      currency: currency?.code,
    });
    if (typeof onSearch === "function") {
      onSearch(query);
    } else {
      navigate(`/flights/results?${query}`);
    }
  };

  const isLoading = isSearching || submitting;
  const isFastVariant = variant === "fast";

  return (
    <form
      onSubmit={handleSubmit}
      className={isFastVariant ? "fast-flight-form" : variant === "results" ? "dtf-results-form" : "rounded-lg bg-white p-4 shadow-2xl ring-1 ring-slate-200/80 sm:p-5"}
    >
      {/* Top Options Bar: Trip Types, Nonstop, and Passenger/Cabin selector */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
        <div className="flex items-center gap-5 sm:gap-6 flex-wrap">
          {/* Round-trip */}
          <label className="group flex items-center gap-2 cursor-pointer text-sm font-medium select-none">
            <input
              type="radio"
              name="tripType"
              value="round"
              checked={tripType === "round"}
              onChange={() => {
                setTripType("round");
                setError("");
              }}
              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-slate-300 cursor-pointer accent-blue-600"
            />
            <span
              className={
                tripType === "round"
                  ? "font-semibold text-slate-900"
                  : "text-slate-600 group-hover:text-slate-900"
              }
            >
              Round-trip
            </span>
          </label>

          {/* One-way */}
          <label className="group flex items-center gap-2 cursor-pointer text-sm font-medium select-none">
            <input
              type="radio"
              name="tripType"
              value="oneway"
              checked={tripType === "oneway"}
              onChange={() => {
                setTripType("oneway");
                setError("");
              }}
              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-slate-300 cursor-pointer accent-blue-600"
            />
            <span
              className={
                tripType === "oneway"
                  ? "font-semibold text-slate-900"
                  : "text-slate-600 group-hover:text-slate-900"
              }
            >
              One-way
            </span>
          </label>

          {/* Divider */}
          <div className="hidden sm:block h-4 w-px bg-slate-200" />

          {/* Nonstop checkbox */}
          <label className="group flex items-center gap-2 cursor-pointer text-sm font-medium select-none">
            <input
              type="checkbox"
              checked={nonstopOnly}
              onChange={(e) => setNonstopOnly(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer accent-blue-600"
            />
            <span
              className={
                nonstopOnly
                  ? "font-semibold text-slate-900"
                  : "text-slate-600 group-hover:text-slate-900"
              }
            >
              Nonstop
            </span>
          </label>
        </div>

        {/* Passenger & Cabin Dropdown Trigger (e.g. 👤 1 adult · Economy) */}
        <PassengerSelector
          pax={pax}
          cabin={cabin}
          onChange={({ pax: p, cabin: c }) => {
            setPax(p);
            setCabin(c);
          }}
        />
      </div>

      {/* Main Search Row: Distinct Leaving From and Going To joined between them by arrows */}
      <div className="mt-4 flex flex-col gap-3 lg:flex-row lg:items-center">
        {/* Origin & Destination: Distinct separate fields joined between them by the swap button */}
        <div className="flex flex-1 flex-col sm:flex-row items-center gap-2">
          {/* Leaving from - distinct field */}
          <div className="w-full sm:flex-1">
            <AirportAutocomplete
              placeholder="Leaving from"
              value={from}
              onChange={setFrom}
              showIcon={false}
            />
          </div>

          {/* Swap Button joining between the two fields */}
          <button
            type="button"
            onClick={swap}
            aria-label="Swap origin and destination"
            title="Swap departure and arrival"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-slate-200 bg-white text-blue-600 shadow-xs hover:border-blue-400 hover:bg-blue-50 hover:text-blue-700 hover:scale-105 active:scale-95 transition-all cursor-pointer"
          >
            <svg
              viewBox="0 0 24 24"
              className="h-4 w-4 text-blue-600 transition-transform sm:rotate-0 rotate-90"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
            </svg>
          </button>

          {/* Going to - distinct field */}
          <div className="w-full sm:flex-1">
            <AirportAutocomplete
              placeholder="Going to"
              value={to}
              onChange={setTo}
              showIcon={false}
            />
          </div>
        </div>

        {/* Dates */}
        {tripType === "round" ? (
          <div className="lg:w-60">
            <DatePicker
              range
              placeholder="Depart - Return"
              min={today}
              startValue={date}
              endValue={returnDate}
              onRangeChange={(s, e) => {
                setDate(s || "");
                setReturnDate(e || "");
              }}
            />
          </div>
        ) : (
          <div className="lg:w-48">
            <DatePicker
              placeholder="Depart"
              value={date}
              min={today}
              onChange={setDate}
            />
          </div>
        )}

        {/* Search button */}
        <button
          type="submit"
          disabled={isLoading}
          className="btn-primary h-[46px] rounded-lg px-8 font-semibold shadow-sm hover:shadow transition disabled:opacity-70 flex items-center justify-center gap-2 cursor-pointer shrink-0"
        >
          {isLoading ? (
            <>
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
              <span>Searching…</span>
            </>
          ) : (
            <>
              <svg
                viewBox="0 0 24 24"
                className="h-4 w-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="11" cy="11" r="7" />
                <path d="M21 21l-4-4" />
              </svg>
              <span>Search</span>
            </>
          )}
        </button>
      </div>

      {error && (
        <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
          {error}
        </p>
      )}
    </form>
  );
}
