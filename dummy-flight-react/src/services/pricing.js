import api from "./api";

export const getPublicPricing = (currency) =>
  api.get("/pricing", { params: currency ? { currency } : {} }).then((r) => r.data);
