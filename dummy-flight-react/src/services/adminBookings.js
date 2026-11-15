import api from "./api";

/**
 * Fetch paginated list of bookings for the admin panel.
 */
export const getAdminBookings = (params = {}) =>
  api.get("/admin/bookings", { params }).then((r) => r.data);

/**
 * Fetch a single booking's full details by ID or PNR.
 */
export const getAdminBookingById = (id) =>
  api.get(`/admin/bookings/${id}`).then((r) => r.data);

/**
 * Update a booking's status (paid, pending, cancelled).
 */
export const updateAdminBookingStatus = (id, status) =>
  api.patch(`/admin/bookings/${id}/status`, { status }).then((r) => r.data);

/**
 * Delete a booking.
 */
export const deleteAdminBooking = (id) =>
  api.delete(`/admin/bookings/${id}`).then((r) => r.data);

/**
 * Download official flight ticket PDF.
 */
export const downloadAdminTicketPdf = async (identifier) => {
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
