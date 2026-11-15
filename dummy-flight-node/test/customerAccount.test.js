process.env.NODE_ENV = "test";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const jwt = require("jsonwebtoken");
const config = require("../src/config");
const User = require("../src/models/user/user");
const FlightBookings = require("../src/models/flights/flightReview");

const makeUser = ({ id, email, name, isGuest = false }) => ({
  _id: id,
  name,
  email,
  isGuest,
  role: "user",
  status: "active",
  bookingsCount: 1,
  customerSessionVersion: 0,
  customerOtpHash: null,
  customerOtpExpiresAt: null,
  customerOtpAttempts: 0,
  customerOtpLastSentAt: null,
  pendingCustomerName: "",
  toString() { return this._id; },
  async save() { return this; },
});

test("customer registration, verified login, owned order history, document access and logout", async (t) => {
  const usersByEmail = new Map();
  const usersById = new Map();
  const order = {
    _id: "64b000000000000000000099",
    userId: null,
    email: "traveller@example.com",
    contactEmail: "traveller@example.com",
    bookingReference: "DF-TEST01",
    bookingId: "DF-TEST01",
    pnr: "TEST01",
    status: "paid",
    totalPrice: 25,
    chargedAmountMinor: 2500,
    paymentCurrency: "INR",
    paymentCurrencyDecimals: 2,
    currency: "INR",
    flight: {
      departure: { code: "AMD", time: "2026-12-15T10:00:00Z" },
      arrival: { code: "DXB", time: "2026-12-15T12:00:00Z" },
      airline: "Test Air",
      airlineCode: "TA",
      legs: [],
    },
    searchData: { origin: "AMD", destination: "DXB", departureDate: "2026-12-15" },
    passengers: [{ prefix: "Mr", firstName: "Test", lastName: "Traveller", type: "adult" }],
    createdAt: new Date("2026-11-14T12:00:00Z"),
    paidAt: new Date("2026-11-14T12:01:00Z"),
  };
  let lastBookingLookup = null;

  t.mock.method(User, "findOne", (query) => ({
    select: async () => usersByEmail.get(query.email) || null,
  }));
  t.mock.method(User, "findById", (id) => ({
    select: async () => usersById.get(String(id)) || null,
  }));
  t.mock.method(User, "create", async (data) => {
    const id = `64b0000000000000000000${String(usersByEmail.size + 1).padStart(2, "0")}`;
    const user = makeUser({ id, ...data });
    user.save = async function save() {
      usersByEmail.set(this.email, this);
      usersById.set(this._id, this);
      return this;
    };
    await user.save();
    return user;
  });
  t.mock.method(FlightBookings, "find", (query) => ({
    sort: async () => {
      const email = query.$or.find((part) => part.email)?.email || query.$or.find((part) => part.contactEmail)?.contactEmail;
      const userId = query.$or.find((part) => part.userId)?.userId;
      return order && (order.email === email || String(order.userId || "") === String(userId || "")) ? [order] : [];
    },
  }));
  t.mock.method(FlightBookings, "findOne", async (query) => {
    lastBookingLookup = query;
    if (query.$and) {
      const orderConditions = query.$and[0].$or || [];
      const orderMatches = orderConditions.some((part) => Object.values(part).includes("DF-TEST01") || Object.values(part).includes("TEST01"));
      const ownerConditions = query.$and[1].$or || [];
      const ownerMatches = ownerConditions.some((part) =>
        String(part.userId || "") === String(order.userId || "") ||
        part.email === order.email ||
        part.contactEmail === order.contactEmail
      );
      return orderMatches && ownerMatches ? { ...order, userId: usersByEmail.get(order.email)?._id } : null;
    }
    const matchesPublicRef = (query.$or || []).some((part) => Object.values(part).includes("DF-TEST01"));
    return matchesPublicRef ? order : null;
  });

  const app = require("../src/app");
  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const base = `http://127.0.0.1:${server.address().port}/api`;
  const call = async (path, { method = "GET", body, token } = {}) => {
    const response = await fetch(`${base}${path}`, {
      method,
      headers: {
        ...(body ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    const contentType = response.headers.get("content-type") || "";
    return {
      status: response.status,
      data: contentType.includes("application/json") ? await response.json() : Buffer.from(await response.arrayBuffer()),
      contentType,
    };
  };

  const legacyToken = jwt.sign({ sub: "64b000000000000000000001", email: "traveller@example.com" }, config.jwtSecret, { expiresIn: "5m" });
  assert.equal((await call("/user/bookings", { token: legacyToken })).status, 401);
  assert.equal((await call("/user/bookings")).status, 401);

  const requestRegistration = await call("/user/register", {
    method: "POST", body: { email: "traveller@example.com", name: "Test Traveller" },
  });
  assert.equal(requestRegistration.status, 200);
  const registrationCode = requestRegistration.data.data.devOtp;
  assert.match(registrationCode, /^\d{6}$/);

  const verified = await call("/user/verify-otp", {
    method: "POST", body: { email: "traveller@example.com", otp: registrationCode },
  });
  assert.equal(verified.status, 200);
  assert.equal(verified.data.data.user.name, "Test Traveller");
  const token = verified.data.data.token;
  const accountUser = usersByEmail.get("traveller@example.com");
  order.userId = accountUser._id;

  const profile = await call("/user/me", { token });
  assert.equal(profile.status, 200);
  assert.equal(profile.data.data.email, "traveller@example.com");

  const orders = await call("/user/bookings", { token });
  assert.equal(orders.status, 200);
  assert.equal(orders.data.data.length, 1);
  assert.equal(orders.data.data[0].orderId, "DF-TEST01");
  assert.equal(orders.data.data[0].route.origin, "AMD");
  assert.equal(orders.data.data[0].route.destination, "DXB");
  assert.equal(orders.data.data[0].amount, 25);
  assert.equal(orders.data.data[0].paymentStatus, "paid");

  const document = await call("/user/bookings/DF-TEST01/document", { token });
  assert.equal(document.status, 200);
  assert.match(document.contentType, /application\/pdf/);
  assert.equal(document.data.subarray(0, 4).toString(), "%PDF");
  assert.ok(lastBookingLookup.$and[1].$or.some((part) => part.email === "traveller@example.com"));
  const pnrDocument = await call("/user/bookings/TEST01/document", { token });
  assert.equal(pnrDocument.status, 200, "confirmation-page downloads can identify the owned order by PNR");
  assert.equal((await call("/flights/booking/DF-TEST01/pdf")).status, 401, "legacy PDF route requires sign-in");
  const protectedLegacyDocument = await call("/flights/booking/DF-TEST01/pdf", { token });
  assert.equal(protectedLegacyDocument.status, 200, "legacy PDF route checks an authenticated owner");

  // Simulate the cooldown window having elapsed, then verify returning-user login.
  accountUser.customerOtpLastSentAt = new Date(Date.now() - 60_000);
  const loginRequest = await call("/user/login", { method: "POST", body: { email: "traveller@example.com" } });
  assert.equal(loginRequest.status, 200);
  const login = await call("/user/verify-otp", {
    method: "POST", body: { email: "traveller@example.com", otp: loginRequest.data.data.devOtp },
  });
  assert.equal(login.status, 200);
  const loginToken = login.data.data.token;

  const registrationTwo = await call("/user/register", {
    method: "POST", body: { email: "someone-else@example.com", name: "Other User" },
  });
  const verifiedTwo = await call("/user/verify-otp", {
    method: "POST", body: { email: "someone-else@example.com", otp: registrationTwo.data.data.devOtp },
  });
  const otherOrderHistory = await call("/user/bookings", { token: verifiedTwo.data.data.token });
  assert.equal(otherOrderHistory.status, 200);
  assert.equal(otherOrderHistory.data.data.length, 0);
  const forbiddenDocument = await call("/user/bookings/DF-TEST01/document", { token: verifiedTwo.data.data.token });
  assert.equal(forbiddenDocument.status, 404);

  const loggedOut = await call("/user/logout", { method: "POST", token: loginToken });
  assert.equal(loggedOut.status, 200);
  const expiredSession = await call("/user/bookings", { token: loginToken });
  assert.equal(expiredSession.status, 401);

  const publicLookup = await call("/booking/DF-TEST01");
  assert.equal(publicLookup.status, 200);
  assert.equal(publicLookup.data.data.email, undefined);
  assert.equal(publicLookup.data.data.passengers, undefined);
});
