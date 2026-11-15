const test = require("node:test");
const assert = require("node:assert/strict");
const { currencyForCountry, calculateTotalMinor } = require("../src/helper/pricing");
const { convertMinorAmount } = require("../src/controller/flights/razorpay");

test("regional country mapping covers configured markets", () => {
  const cases = [
    ["IN", "INR"], ["US", "USD"], ["GB", "GBP"], ["DE", "EUR"],
    ["AE", "AED"], ["AU", "AUD"], ["CA", "CAD"],
  ];
  for (const [country, expected] of cases) assert.equal(currencyForCountry(country), expected);
  assert.equal(currencyForCountry("JP"), null);
  assert.equal(currencyForCountry("xx"), null);
});

test("per-person pricing uses integer minor units and handles all passenger counts", () => {
  assert.equal(calculateTotalMinor(2500, 1), 2500);
  assert.equal(calculateTotalMinor(2500, 3), 7500);
  assert.equal(calculateTotalMinor(100, 3), 300);
  assert.equal(calculateTotalMinor(2500, 3, false), 2500);
  assert.equal(calculateTotalMinor(2500, 0), 2500);
  assert.throws(() => calculateTotalMinor(Number.MAX_SAFE_INTEGER, 2), /Invalid configured/);
});

test("FX quote converts to target minor units with configured margin and rounding", () => {
  assert.deepEqual(convertMinorAmount(300, 2, 94.26, 2), { rate: 94.26, amountMinor: 28278 });
  assert.deepEqual(convertMinorAmount(100, 2, 94.26, 2, 1), { rate: 95.2026, amountMinor: 9520 });
  assert.deepEqual(convertMinorAmount(123, 2, 1.5, 0), { rate: 1.5, amountMinor: 2 });
  assert.throws(() => convertMinorAmount(100, 2, 0, 2), /Invalid currency conversion/);
});
