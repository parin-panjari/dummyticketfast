const express = require("express");
const router = express.Router();
const flightRoutes = require("./flight.routes");
const adminRoutes = require("./admin.routes");
const userRoutes = require("./user.routes");
const { getPublicPricing } = require("../controller/pricing/public");
const {
  getBookingDetails,
  downloadBookingPdf,
  resendBookingEmail,
  handleRazorpayWebhook,
} = require("../controller/flights");

router.use("/flights", flightRoutes);
router.use("/admin", adminRoutes);
router.use("/user", userRoutes);
router.get("/pricing", getPublicPricing);

// Customer booking detail routes
router.get("/booking/:identifier", getBookingDetails);
router.post("/booking-details", getBookingDetails);
router.get("/booking/:identifier/pdf", downloadBookingPdf);
router.get("/download-ticket/:identifier", downloadBookingPdf);
router.post("/download-ticket", downloadBookingPdf);
router.post("/booking/:identifier/resend-email", resendBookingEmail);
router.post("/resend-email", resendBookingEmail);

// express.json middleware preserves exact bytes in req.rawBody before this route.
router.post("/webhooks/razorpay", handleRazorpayWebhook);

module.exports = router;
