const express = require("express");
const router = express.Router();
const { emailLogin, getMe, getMyBookings } = require("../controller/user/user");
const { requireCustomerAuth } = require("../middleware/customerAuth");

// Public email-only login endpoint
router.post("/login", emailLogin);

// Protected customer endpoints
router.get("/me", requireCustomerAuth, getMe);
router.get("/bookings", requireCustomerAuth, getMyBookings);

module.exports = router;
