import { useEffect, useState } from "react";

// Returns a debounced copy of `value` that only updates after `delay` ms
// without changes. Used to throttle airport-search API calls while typing.
export default function useDebounce(value, delay = 300) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);

  return debounced;
}
