import api from "./api";

/**
 * Fetch paginated list of users for admin.
 */
export const getAdminUsers = (params = {}) =>
  api.get("/admin/users", { params }).then((r) => r.data);

/**
 * Fetch single user details + booking history by ID or email.
 */
export const getAdminUserById = (id) =>
  api.get(`/admin/users/${id}`).then((r) => r.data);

/**
 * Update user status (active / inactive).
 */
export const updateAdminUserStatus = (id, status) =>
  api.patch(`/admin/users/${id}/status`, { status }).then((r) => r.data);

/**
 * Delete user record.
 */
export const deleteAdminUser = (id) =>
  api.delete(`/admin/users/${id}`).then((r) => r.data);
