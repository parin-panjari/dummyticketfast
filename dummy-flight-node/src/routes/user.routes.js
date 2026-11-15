const express = require("express");
const rateLimit = require("express-rate-limit");
const router = express.Router();
const {
    requestLoginOtp,
    requestRegistrationOtp,
    verifyCustomerOtp,
    logoutCustomer,
    getMe,
    getMyBookings,
    downloadMyBookingDocument,
} = require("../controller/user/user");
const { requireCustomerAuth } = require("../middleware/customerAuth");

const customerAuthLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: "Too many sign-in attempts. Please try again later." },
});

// Email one-time-code sign-in and registration.
router.post("/login", customerAuthLimiter, requestLoginOtp);
router.post("/register", customerAuthLimiter, requestRegistrationOtp);
router.post("/verify-otp", customerAuthLimiter, verifyCustomerOtp);

// Protected customer endpoints
router.get("/me", requireCustomerAuth, getMe);
router.get("/bookings", requireCustomerAuth, getMyBookings);
router.get("/bookings/:identifier/document", requireCustomerAuth, downloadMyBookingDocument);
router.post("/logout", requireCustomerAuth, logoutCustomer);

module.exports = router;
