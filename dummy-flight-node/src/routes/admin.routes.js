const express = require("express");
const rateLimit = require("express-rate-limit");
const router = express.Router();

const { login, verifyOtp, resendOtp, me } = require("../controller/admin/auth");
const {
  getPricing,
  setDefaultCurrency,
  createCurrency,
  updateCurrency,
  deleteCurrency,
  upsertPrice,
  deletePrice,
} = require("../controller/admin/pricing");
const { listVendors, activateVendor } = require("../controller/admin/vendors");
const {
  listBookings,
  getBookingById,
  updateBookingStatus,
  deleteBooking,
} = require("../controller/admin/bookings");
const {
  listUsers,
  getUserById,
  updateUserStatus,
  deleteUser,
} = require("../controller/admin/users");
const {
  listPayments,
  getPaymentById,
} = require("../controller/admin/payments");
const { getDashboardData } = require("../controller/admin/dashboard");
const { adminAuth } = require("../middleware/adminAuth");

// Stricter limiter for auth endpoints to blunt brute-force / enumeration.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many attempts. Please try again later." },
});

router.post("/auth/login", authLimiter, login);
router.post("/auth/verify-otp", authLimiter, verifyOtp);
router.post("/auth/resend-otp", authLimiter, resendOtp);

router.get("/me", adminAuth, me);

// Overview dashboard analytics
router.get("/dashboard", adminAuth, getDashboardData);

// Currency & pricing
router.get("/pricing", adminAuth, getPricing);
router.patch("/pricing/default-currency", adminAuth, setDefaultCurrency);
router.post("/currencies", adminAuth, createCurrency);
router.patch("/currencies/:code", adminAuth, updateCurrency);
router.delete("/currencies/:code", adminAuth, deleteCurrency);
router.put("/prices", adminAuth, upsertPrice);
router.delete("/prices", adminAuth, deletePrice);

// Flight search vendors
router.get("/vendors", adminAuth, listVendors);
router.patch("/vendors/:key/activate", adminAuth, activateVendor);

// Bookings management
router.get("/bookings", adminAuth, listBookings);
router.get("/bookings/:id", adminAuth, getBookingById);
router.patch("/bookings/:id/status", adminAuth, updateBookingStatus);
router.delete("/bookings/:id", adminAuth, deleteBooking);

// Users management
router.get("/users", adminAuth, listUsers);
router.get("/users/:id", adminAuth, getUserById);
router.patch("/users/:id/status", adminAuth, updateUserStatus);
router.delete("/users/:id", adminAuth, deleteUser);

// Payments & Transactions
router.get("/payments", adminAuth, listPayments);
router.get("/payments/:id", adminAuth, getPaymentById);

module.exports = router;
