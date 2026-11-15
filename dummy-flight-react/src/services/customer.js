import api from "./api";

/**
 * Sign in using email only.
 */
export const customerLogin = (email) =>
  api.post("/user/login", { email }).then((r) => r.data);

/**
 * Get current customer profile.
 */
export const getCustomerMe = () =>
  api.get("/user/me").then((r) => r.data);

/**
 * Get all flight bookings for the authenticated customer.
 */
export const getCustomerBookings = () =>
  api.get("/user/bookings").then((r) => r.data);
