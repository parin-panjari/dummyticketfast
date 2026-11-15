import api from "./api";

/**
 * Fetch paginated list of payment transactions for admin.
 */
export const getAdminPayments = (params = {}) =>
  api.get("/admin/payments", { params }).then((r) => r.data);

/**
 * Fetch single payment transaction details by ID.
 */
export const getAdminPaymentById = (id) =>
  api.get(`/admin/payments/${id}`).then((r) => r.data);
