const DEFAULT_TTL_MS = Number(process.env.SEARCH_CACHE_TTL_MS) || 30 * 60 * 1000;
const MAX_ENTRIES = Number(process.env.SEARCH_CACHE_MAX) || 200;

const store = new Map();

const get = (key) => {
  const entry = store.get(key);
  if (!entry) return undefined;
  if (entry.expiresAt <= Date.now()) {
    store.delete(key);
    return undefined;
  }
  store.delete(key);
  store.set(key, entry);
  return entry.value;
};

const set = (key, value, ttlMs = DEFAULT_TTL_MS) => {
  if (store.has(key)) store.delete(key);
  store.set(key, { value, expiresAt: Date.now() + ttlMs });
  while (store.size > MAX_ENTRIES) {
    const oldest = store.keys().next().value;
    store.delete(oldest);
  }
};

const clear = () => store.clear();

module.exports = { get, set, clear, DEFAULT_TTL_MS, MAX_ENTRIES };
