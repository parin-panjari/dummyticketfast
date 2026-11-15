const PREFIX = "df_flight_";

const makeId = () =>
  `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

export const stashSelectedFlight = (flight) => {
  const id = makeId();
  try {
    sessionStorage.setItem(PREFIX + id, JSON.stringify(flight));
    return id;
  } catch (e) {
    return null;
  }
};

export const readSelectedFlight = (id) => {
  if (!id) return null;
  try {
    const raw = sessionStorage.getItem(PREFIX + id);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
};
