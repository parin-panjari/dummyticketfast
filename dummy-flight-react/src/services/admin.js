import api from "./api";

// --- Auth (live) ---
export const adminLogin = (email, password) =>
  api.post("/admin/auth/login", { email, password }).then((r) => r.data);

export const verifyAdminOtp = (email, otp) =>
  api.post("/admin/auth/verify-otp", { email, otp }).then((r) => r.data);

export const resendAdminOtp = (email) =>
  api.post("/admin/auth/resend-otp", { email }).then((r) => r.data);

export const getAdminMe = () => api.get("/admin/me").then((r) => r.data);

/**
 * Data endpoints. These map to the planned /api/admin/* backend.
 * Until those endpoints exist, screens fall back to mock data
 * (see src/data/adminMock.js). Each is written so swapping in the
 * real endpoint is a one-line change.
 */

export const getDashboardStats = () =>
  api.get("/admin/dashboard").then((r) => r.data);

export const listBookings = (params) =>
  api.get("/admin/bookings", { params }).then((r) => r.data);

export const listUsers = (params) =>
  api.get("/admin/users", { params }).then((r) => r.data);

export const listPayments = (params) =>
  api.get("/admin/payments", { params }).then((r) => r.data);

// --- Currency & pricing (live) ---
export const getPricing = () => api.get("/admin/pricing").then((r) => r.data);

export const setDefaultCurrency = (currency) =>
  api.patch("/admin/pricing/default-currency", { currency }).then((r) => r.data);

export const createCurrency = (payload) =>
  api.post("/admin/currencies", payload).then((r) => r.data);

export const updateCurrency = (code, payload) =>
  api.patch(`/admin/currencies/${code}`, payload).then((r) => r.data);

export const deleteCurrency = (code) =>
  api.delete(`/admin/currencies/${code}`).then((r) => r.data);

export const savePrice = (payload) =>
  api.put("/admin/prices", payload).then((r) => r.data);

export const clearPrice = (productKey, currency) =>
  api.delete("/admin/prices", { params: { productKey, currency } }).then((r) => r.data);

// --- Flight vendors ---
export const listVendors = () => api.get("/admin/vendors").then((r) => r.data);

export const activateVendor = (key) =>
  api.patch(`/admin/vendors/${key}/activate`).then((r) => r.data);
