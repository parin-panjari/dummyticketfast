import { useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import useFlightSearch from "./hooks/useFlightSearch";
import useResolvedAirports from "./hooks/useResolvedAirports";
import { stashSelectedFlight } from "./flightSelection";
import FlightSearchForm from "./components/FlightSearchForm";
import FlightFilters from "./components/FlightFilters";
import FlightCard from "./components/FlightCard";
import FlightListSkeleton from "./components/FlightListSkeleton";
import { applyFlightFilters, defaultFilters } from "./flightFilters";
import { trackAnalyticsEvent } from "../../analytics";
import { reviewFlight } from "@services/flights";
import { useCurrency, formatCurrencyAmount } from "@context/CurrencyContext";
import "./flight-results.css";

const PRODUCT_FOR_TRIP = { round: "roundtrip", oneway: "oneway" };

export default function FlightResults() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { loading, error, flights, criteria, refetch } = useFlightSearch(searchParams);
  const { from, to, ready } = useResolvedAirports(criteria.origin, criteria.destination);
  const [filters, setFilters] = useState(() => ({
    ...defaultFilters,
    stops: searchParams.get("nonstop") === "true" ? ["0"] : [],
    airlines: searchParams.get("airline") ? [searchParams.get("airline")] : [],
  }));
  const [showFilters, setShowFilters] = useState(false);
  const { pricing, currency } = useCurrency();

  const handleSearchSubmit = (newQuery) => {
    const currentQuery = searchParams.toString();
    if (newQuery === currentQuery) {
      refetch();
    } else {
      navigate(`/flights/results?${newQuery}`);
    }
  };

  const initial = {
    tripType: criteria.tripType,
    from,
    to,
    date: criteria.departureDate,
    returnDate: criteria.returnDate,
    pax: { adults: criteria.adults, children: criteria.children, infants: criteria.infants },
    cabin: criteria.cabinClass,
  };

  const filtered = useMemo(() => applyFlightFilters(flights, filters), [flights, filters]);
  const activeFilterCount = filters.stops.length + filters.buckets.length + filters.airlines.length + Number(filters.maxDuration != null);
  const totalPax = criteria.adults + criteria.children + criteria.infants;

  const departureLabel = criteria.departureDate
    ? new Date(`${criteria.departureDate}T00:00:00`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" })
    : "Select travel date";
  const originLabel = from?.city || from?.name || criteria.origin;
  const destinationLabel = to?.city || to?.name || criteria.destination;
  const priceLabel = useMemo(() => {
    const key = PRODUCT_FOR_TRIP[criteria.tripType] || "oneway";
    const product = pricing?.products?.find((p) => p.key === key);
    if (!product || product.amount == null || !currency) return null;
    const units = product.amount / 10 ** (currency.decimals ?? 2);
    return formatCurrencyAmount(units, currency);
  }, [pricing, currency, criteria.tripType]);

  const [selectingFlightId, setSelectingFlightId] = useState(null);

  const handleSelect = async (flight) => {
    trackAnalyticsEvent("select_flight", { currency: currency?.code });
    try {
      setSelectingFlightId(flight.id);
      const res = await reviewFlight({
        flight,
        currency: currency?.code,
        searchData: {
          origin: criteria.origin,
          destination: criteria.destination,
          departureDate: criteria.departureDate,
          returnDate: criteria.returnDate,
          adults: criteria.adults,
          children: criteria.children,
          infants: criteria.infants,
          tripType: criteria.tripType,
          cabinClass: criteria.cabinClass,
        },
      });

      const reviewId = res?.data?.id;
      if (reviewId) {
        navigate(`/flights/checkout?reviewId=${reviewId}`);
        return;
      }
    } catch (err) {
      console.error("Error creating flight review:", err);
    } finally {
      setSelectingFlightId(null);
    }

    // Fallback if review creation fails
    const selectionId = stashSelectedFlight(flight);
    if (!selectionId) return;
    const params = new URLSearchParams(searchParams);
    params.set("id", selectionId);
    navigate(`/flights/checkout?${params.toString()}`);
  };

  const hasFlights = !loading && !error && flights.length > 0;

  return (
    <section className="dtf-results-page">
      <div className="container-px">
        <div className="dtf-results-search-wrap">
          {ready ? (
            <FlightSearchForm
              initial={initial}
              isSearching={loading}
              onSearch={handleSearchSubmit}
              variant="results"
            />
          ) : (
            <div className="h-28 animate-pulse rounded-lg bg-white ring-1 ring-slate-100" />
          )}
        </div>

        <div className="dtf-results-heading">
          <div>
            <span className="dtf-results-eyebrow">YOUR FLIGHT OPTIONS</span>
            <h1>{originLabel} <span aria-hidden="true">→</span> {destinationLabel}</h1>
            <p>{departureLabel} <span>·</span> {criteria.tripType === "round" ? "Round trip" : "One way"} <span>·</span> {totalPax} {totalPax === 1 ? "traveller" : "travellers"}</p>
          </div>
          {hasFlights && <div className="dtf-results-count"><strong>{filtered.length.toLocaleString("en-IN")}</strong><span>{filtered.length === 1 ? "option" : "options"}</span></div>}
        </div>

        <div className="dtf-results-layout">
          {hasFlights && (
            <>
              <div className="dtf-results-toolbar">
                <button
                  type="button"
                  className="dtf-filter-toggle"
                  aria-expanded={showFilters}
                  aria-controls="dtf-filter-panel"
                  onClick={() => setShowFilters((open) => !open)}
                >
                  <FilterIcon />
                  Filters
                  {activeFilterCount > 0 && <span>{activeFilterCount}</span>}
                  <ChevronIcon open={showFilters} />
                </button>
                <p>Showing <strong>{filtered.length.toLocaleString("en-IN")}</strong> of {flights.length.toLocaleString("en-IN")} options</p>
              </div>
              {showFilters && (
                <div className="dtf-results-filter-panel" id="dtf-filter-panel">
                  <FlightFilters flights={flights} filters={filters} onChange={setFilters} />
                </div>
              )}
            </>
          )}
          <div className="dtf-results-list">
            {loading && <FlightListSkeleton />}

            {!loading && error && (
              <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-center shadow-xs">
                <p className="font-semibold text-red-700">{error}</p>
                <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => refetch()}
                    className="btn-primary px-5 py-2.5 text-sm font-bold shadow-xs cursor-pointer"
                  >
                    Retry Search
                  </button>
                  <Link
                    to="/#flight-search"
                    className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
                  >
                    Back to search
                  </Link>
                </div>
              </div>
            )}

            {!loading && !error && flights.length === 0 && (
              <div className="rounded-2xl border border-slate-100 bg-white p-10 text-center">
                <p className="font-semibold text-ink">No flights found</p>
                <p className="mt-1 text-sm text-ink-muted">Try different dates or airports.</p>
              </div>
            )}

            {hasFlights && filtered.length === 0 && (
              <div className="rounded-2xl border border-slate-100 bg-white p-8 text-center text-sm text-ink-muted">
                No flights match your filters.
              </div>
            )}

            {hasFlights &&
              filtered.map((f) => (
                <FlightCard
                  key={f.id}
                  flight={f}
                  priceLabel={priceLabel}
                  onSelect={handleSelect}
                  selecting={selectingFlightId === f.id}
                />
              ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function FilterIcon() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M7 12h10m-7 6h4" /></svg>;
}

function ChevronIcon({ open }) {
  return <svg className={open ? "open" : ""} viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>;
}
