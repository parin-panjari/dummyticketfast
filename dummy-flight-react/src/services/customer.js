import api from "./api";

export const requestCustomerLoginCode = (email) =>
  api.post("/user/login", { email }).then((r) => r.data);

export const requestCustomerRegistrationCode = ({ email, name }) =>
  api.post("/user/register", { email, name }).then((r) => r.data);

export const verifyCustomerCode = ({ email, otp }) =>
  api.post("/user/verify-otp", { email, otp }).then((r) => r.data);

export const logoutCustomerSession = (token) =>
  api.post("/user/logout", {}, { headers: { Authorization: `Bearer ${token}` } }).then((r) => r.data);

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

export const downloadCustomerBookingDocument = async (identifier) => {
  const response = await api.get(`/user/bookings/${encodeURIComponent(identifier)}/document`, {
    responseType: "blob",
  });
  const blob = new Blob([response.data], { type: "application/pdf" });
  const url = window.URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `${identifier}_ITINERARY.pdf`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => window.URL.revokeObjectURL(url), 1000);
};
