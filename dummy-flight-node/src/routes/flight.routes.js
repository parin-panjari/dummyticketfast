const express = require("express");
const router = express.Router();
const { requireCustomerAuth } = require("../middleware/customerAuth");
const {
  searchAirport,
  getFamousAirports,
  searchFlights,
  reviewFlightData,
  getReviewFlightData,
  updateReviewFlightData,
  getBookingDetails,
  downloadBookingPdf,
  resendBookingEmail,
  getPaymentSecretFn,
  prepareRazorpayPayment,
  createRazorpayOrder,
  verifyRazorpayPayment,
} = require("../controller/flights");

// Flight and airport search
router.get("/airports/search", searchAirport);
router.post("/airports/famous", getFamousAirports);
router.post("/search-flights", searchFlights);

// Flight reservation review & customer booking
router.post("/review-flight", reviewFlightData);
router.get("/review-flight/:id", getReviewFlightData);
router.put("/review-flight/:id", updateReviewFlightData);
router.get("/booking/:identifier", getBookingDetails);
router.post("/booking-details", getBookingDetails);
router.get("/booking/:identifier/pdf", requireCustomerAuth, downloadBookingPdf);
router.get("/download-ticket/:identifier", requireCustomerAuth, downloadBookingPdf);
router.post("/download-ticket", requireCustomerAuth, downloadBookingPdf);
router.post("/booking/:identifier/resend-email", requireCustomerAuth, resendBookingEmail);
router.post("/resend-email", requireCustomerAuth, resendBookingEmail);

// Stripe Payment Endpoints (Matching Dahrtours structure)
router.post("/get-payment-secret", getPaymentSecretFn);
router.post("/razorpay/create-order", createRazorpayOrder);
router.post("/razorpay/prepare", prepareRazorpayPayment);
router.post("/razorpay/verify", verifyRazorpayPayment);

module.exports = router;
