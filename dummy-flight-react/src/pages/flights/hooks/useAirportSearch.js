import { useEffect, useState } from "react";
import { searchAirports } from "@services/flights";
import useDebounce from "@hooks/useDebounce";

export const MIN_AIRPORT_CHARS = 3;

export default function useAirportSearch(term, enabled = true) {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const debounced = useDebounce(term, 300);

  useEffect(() => {
    const query = (debounced || "").trim();
    if (!enabled || query.length < MIN_AIRPORT_CHARS) {
      setResults([]);
      setLoading(false);
      return undefined;
    }

    let active = true;
    setLoading(true);
    searchAirports(query, 8)
      .then((res) => {
        if (active) setResults(Array.isArray(res?.data) ? res.data : []);
      })
      .catch(() => {
        if (active) setResults([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [debounced, enabled]);

  return { results, loading, minChars: MIN_AIRPORT_CHARS };
}
