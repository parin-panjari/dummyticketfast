import api from "./api";

// Flight + airport endpoints, mapped to the Node backend routes.
export const searchAirports = (query, limit = 10) =>
  api
    .get("/flights/airports/search", { params: { query, limit } })
    .then((r) => r.data);

export const getFamousAirports = (timeZone) =>
  api.post("/flights/airports/famous", { timeZone }).then((r) => r.data);

export const searchFlights = (payload, config) =>
  api.post("/flights/search-flights", payload, config).then((r) => r.data);

export const reviewFlight = (payload) =>
  api.post("/flights/review-flight", payload).then((r) => r.data);

export const getReviewFlight = (id) =>
  api.get(`/flights/review-flight/${id}`).then((r) => r.data);

export const updateReviewFlight = (id, payload) =>
  api.put(`/flights/review-flight/${id}`, payload).then((r) => r.data);

// Customer Booking Details (Supports lookup by PNR, booking reference DF-*, or ID)
export const getBookingDetails = (identifier) =>
  api.get(`/flights/booking/${identifier}`).then((r) => r.data);

// Download Flight Ticket PDF as a downloadable file
export const downloadBookingPdf = async (identifier) => {
  const response = await api.get(`/flights/booking/${identifier}/pdf`, {
    responseType: "blob",
  });
  const blob = new Blob([response.data], { type: "application/pdf" });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${identifier}_FLIGHT_TICKET.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(url);
};

// Resend Booking Confirmation Email with PDF ticket attachment
export const resendBookingEmail = (identifier, email) =>
  api.post(`/flights/booking/${identifier}/resend-email`, { email }).then((r) => r.data);

// Stripe Payment Endpoints (Matching Dahrtours structure)
export const getPaymentSecret = ({ totalPrice, currency, reviewId }) =>
  api.post("/flights/get-payment-secret", { totalPrice, currency, reviewId }).then((r) => r.data);

export const prepareRazorpayPayment = ({ reviewId }) =>
  api.post("/flights/razorpay/prepare", { reviewId }).then((r) => r.data);

export const createRazorpayOrder = ({ reviewId, quoteId }) =>
  api.post("/flights/razorpay/create-order", { reviewId, quoteId }).then((r) => r.data);

export const verifyRazorpayPayment = (payload) =>
  api.post("/flights/razorpay/verify", payload).then((r) => r.data);
