import { useEffect, useState } from "react";
import { searchAirports } from "@services/flights";

const findByCode = (list, code) => {
  if (!code) return null;
  const match = (list || []).find((a) => a.code === code);
  return match || { code };
};

const resolve = (code) =>
  code
    ? searchAirports(code, 5)
        .then((r) => findByCode(r?.data, code))
        .catch(() => ({ code }))
    : Promise.resolve(null);

export default function useResolvedAirports(originCode, destinationCode) {
  const [state, setState] = useState({ from: null, to: null, ready: false });

  useEffect(() => {
    let active = true;
    if (!originCode && !destinationCode) {
      setState({ from: null, to: null, ready: true });
      return undefined;
    }
    setState({ from: null, to: null, ready: false });
    Promise.all([resolve(originCode), resolve(destinationCode)]).then(([from, to]) => {
      if (active) setState({ from, to, ready: true });
    });
    return () => {
      active = false;
    };
  }, [originCode, destinationCode]);

  return state;
}
