import axios from "axios";
import config from "@config";

// Shared axios instance. All backend calls go through here so interceptors,
// auth headers, and error normalization live in one place.
const api = axios.create({
  baseURL: config.apiBaseUrl,
  timeout: 45000,
  headers: { "Content-Type": "application/json" },
});

// Attach auth token (admin or customer) appropriately.
api.interceptors.request.use((cfg) => {
  if (cfg.headers.Authorization) return cfg;

  const adminToken = localStorage.getItem("df_token");
  const customerToken = localStorage.getItem("df_customer_token");

  const isAdminRequest = cfg.url && cfg.url.includes("/admin");
  const token = isAdminRequest ? adminToken : (customerToken || adminToken);

  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  return cfg;
});

// Normalize errors into { message, status, errors } for callers.
api.interceptors.response.use(
  (res) => res,
  (err) => {
    const normalized = {
      status: err.response?.status ?? 0,
      message:
        err.response?.data?.message ||
        err.message ||
        "Something went wrong. Please try again.",
      errors: err.response?.data?.errors ?? null,
    };
    return Promise.reject(normalized);
  }
);

export default api;
