import { useEffect, useState } from "react";
import { searchFlights } from "@services/flights";
import { readFlightQuery, isValidCriteria } from "../flightParams";
import { useCurrency } from "@context/CurrencyContext";
import { trackAnalyticsEvent } from "../../../analytics";

export default function useFlightSearch(searchParams) {
  const { currency } = useCurrency();
  const [state, setState] = useState({ loading: true, error: "", flights: [] });
  const [refreshIndex, setRefreshIndex] = useState(0);
  const criteria = readFlightQuery(searchParams);
  const key = searchParams.toString();

  const refetch = () => {
    setRefreshIndex((prev) => prev + 1);
  };

  useEffect(() => {
    if (!isValidCriteria(criteria)) {
      setState({ loading: false, error: "Missing search details.", flights: [] });
      return undefined;
    }

    let active = true;
    const controller = new AbortController();
    setState({ loading: true, error: "", flights: [] });

    searchFlights(
      {
        origin: criteria.origin,
        destination: criteria.destination,
        departureDate: criteria.departureDate,
        returnDate: criteria.returnDate,
        adults: criteria.adults,
        children: criteria.children,
        infants: criteria.infants,
        cabinClass: criteria.cabinClass,
      },
      { signal: controller.signal }
    )
      .then((res) => {
        if (active) {
          const results = Array.isArray(res?.data) ? res.data : [];
          setState({ loading: false, error: "", flights: results });
          trackAnalyticsEvent("view_search_results", {
            result_count: results.length,
            currency: currency?.code,
          });
        }
      })
      .catch((err) => {
        if (active) {
          setState({
            loading: false,
            error: err?.response?.data?.message || err?.message || "Failed to search flights.",
            flights: [],
          });
        }
      });

    return () => {
      active = false;
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, refreshIndex]);

  return { ...state, criteria, refetch };
}
