/**
 * Money is stored and moved around in integer MINOR units (e.g. cents) to keep
 * every calculation exact. These helpers convert to/from the human "major"
 * amount using the currency's decimal count.
 */

// 15.00 -> 1500 (decimals = 2);  1500 -> 150000 is wrong, callers pass major.
const toMinor = (major, decimals = 2) =>
  Math.round(Number(major) * 10 ** decimals);

// 1500 -> 15 (decimals = 2)
const toMajor = (minor, decimals = 2) => Number(minor) / 10 ** decimals;

// (1500, { symbol: "$", decimals: 2 }) -> "$15.00"
const formatMoney = (minor, { symbol = "", decimals = 2 } = {}) =>
  `${symbol}${toMajor(minor, decimals).toFixed(decimals)}`;

module.exports = { toMinor, toMajor, formatMoney };
