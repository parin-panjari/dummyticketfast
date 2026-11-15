const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");
const config = require("../../config");
const FlightBookings = require("../../models/flights/flightReview");
const User = require("../../models/user/user");
const { getProductPrice, getDefaultCurrencyCode } = require("../../helper/pricing");
const { success, error } = require("../../helper/ApiResponse");
const logger = require("../../config/logger");
const {
    captureStripePaymentIntent,
} = require("../../helper/getpaymentSecret");
const { generateUniquePNR } = require("../../helper/pnrGenerator");
const { generateTicketPdfBuffer } = require("../../helper/ticketPdf");
const { sendBookingConfirmationEmail } = require("../../helper/email");

const VALID_PREFIX = ["Mr", "Mrs", "Ms", "Miss", "Master", "Dr"];
const VALID_TYPE = ["adult", "child", "infant"];

const productKeyForTrip = (tripType) => (tripType === "round" ? "roundtrip" : "oneway");

/**
 * Sign customer JWT token for automated customer login upon booking.
 */
const signCustomerToken = (user) => {
    if (!user) return null;
    return jwt.sign(
        { sub: user._id.toString(), email: user.email, role: user.role || "user" },
        config.jwtSecret,
        { expiresIn: "30d" }
    );
};

/**
 * Helper to link or create a guest user if first-time booking with this email.
 */
async function linkOrCreateGuestUser(email) {
    if (!email) return null;
    const cleanEmail = String(email).trim().toLowerCase();
    if (!cleanEmail) return null;

    let user = await User.findOne({ email: cleanEmail });
    if (!user) {
        user = await User.create({
            email: cleanEmail,
            name: cleanEmail.split("@")[0],
            isGuest: true,
            role: "user",
            status: "active",
            bookingsCount: 1,
            lastBookingAt: new Date(),
        });
    } else {
        user.bookingsCount = (user.bookingsCount || 0) + 1;
        user.lastBookingAt = new Date();
        await user.save();
    }
    return user;
}

/**
 * Create a new flight review / reservation draft.
 * Automatically generates a custom 6-character PNR (e.g. 8K3P2Q) and reference (e.g. DF-8K3P2Q).
 * Handles guest user registration if first time email.
 * POST /api/flights/review-flight
 */
const reviewFlightData = async (req, res) => {
    try {
        const { flight, searchData, passengers, contact, email, currency: requestedCurrency } = req.body;
        if (!flight || !searchData) {
            return error(res, "Flight and searchData are required", 400);
        }

        const adults = Number(searchData.adults) || 1;
        const children = Number(searchData.children) || 0;
        const infants = Number(searchData.infants) || 0;
        const passengerCount = adults + children + infants;

        let cleanPassengers = [];
        if (Array.isArray(passengers) && passengers.length) {
            cleanPassengers = passengers.map((p) => ({
                prefix: VALID_PREFIX.includes(p.prefix) ? p.prefix : "Mr",
                firstName: String(p.firstName || "").trim(),
                lastName: String(p.lastName || "").trim(),
                type: VALID_TYPE.includes(p.type) ? p.type : "adult",
            }));
            const invalid = cleanPassengers.find((p) => !p.firstName || !p.lastName);
            if (invalid) {
                return error(res, "Each passenger needs a first and last name", 400);
            }
        }

        const currencyCode = String(requestedCurrency || await getDefaultCurrencyCode()).trim().toUpperCase();
        let pricing;
        try {
            pricing = await getProductPrice(productKeyForTrip(searchData.tripType), currencyCode, passengerCount);
        } catch (pricingError) {
            return error(res, pricingError.message || "Pricing is not configured for this currency", 400);
        }

        // Customer email handling
        const customerEmail = String(email || contact?.email || "").trim().toLowerCase();
        let user = null;
        if (customerEmail) {
            user = await linkOrCreateGuestUser(customerEmail);
        }

        const review = await FlightBookings.create({
            flight,
            searchData: {
                origin: String(searchData.origin || "").trim().toUpperCase(),
                destination: String(searchData.destination || "").trim().toUpperCase(),
                departureDate: String(searchData.departureDate || "").trim(),
                returnDate: String(searchData.returnDate || "").trim(),
                tripType: String(searchData.tripType || "oneway").trim(),
                cabinClass: String(searchData.cabinClass || "economy").trim(),
                adults,
                children,
                infants,
            },
            passengers: cleanPassengers,
            totalPrice: pricing.totalPrice,
            currency: pricing.currency,
            currencyDecimals: pricing.currencyDecimals,
            perPassengerAmountMinor: pricing.perPassengerAmountMinor,
            totalPriceMinor: pricing.totalPriceMinor,
            passengerCount: pricing.passengerCount,
            status: "pending",
            email: customerEmail,
            contactEmail: customerEmail,
            contactPhone: String(contact?.phone || "").trim(),
            userId: user ? user._id : null,
            isGuest: user ? user.isGuest : true,
            transactionId: "",
            paymentIntentId: "",
            adult: adults,
            child: children,
            infant: infants,
        });

        const responseData = {
            id: review._id.toString(),
            pnr: review.pnr,
            bookingReference: review.bookingReference,
            bookingId: review.bookingId,
            flight: review.flight,
            passengers: review.passengers,
            totalPrice: review.totalPrice,
            currency: review.currency,
            currencyDecimals: review.currencyDecimals,
            perPassengerAmountMinor: review.perPassengerAmountMinor,
            totalPriceMinor: review.totalPriceMinor,
            passengerCount: review.passengerCount,
            status: review.status,
            email: review.email,
            isGuest: review.isGuest,
            transactionId: review.transactionId,
            paidAt: review.paidAt,
            contact: {
                email: review.email,
                phone: review.contactPhone,
            },
            searchQuery: {
                adults,
                children,
                infants,
                tripType: searchData.tripType || "oneway",
            },
            auth: user
                ? {
                      token: signCustomerToken(user),
                      user: {
                          id: user._id.toString(),
                          email: user.email,
                          isGuest: user.isGuest,
                          role: user.role,
                      },
                  }
                : null,
            createdAt: review.createdAt,
        };
        return success(res, responseData, "Flight data reviewed successfully", 200, {});
    } catch (err) {
        logger.error("Error in reviewFlightData:", err);
        return error(res, "Failed to review flight data", 500, err.message);
    }
};

/**
 * Get review details by ID.
 * GET /api/flights/review-flight/:id
 */
const getReviewFlightData = async (req, res) => {
    try {
        const { id } = req.params;
        if (!id) {
            return error(res, "Review ID is required", 400);
        }

        const review = await FlightBookings.findById(id);
        if (!review) {
            return error(res, "Flight review not found", 404);
        }

        const responseData = {
            id: review._id.toString(),
            pnr: review.pnr || "",
            bookingReference: review.bookingReference || "",
            bookingId: review.bookingId || "",
            flight: review.flight,
            passengers: review.passengers,
            totalPrice: review.totalPrice,
            currency: review.currency,
            currencyDecimals: review.currencyDecimals,
            perPassengerAmountMinor: review.perPassengerAmountMinor,
            totalPriceMinor: review.totalPriceMinor,
            passengerCount: review.passengerCount,
            status: review.status,
            email: review.email || review.contactEmail || "",
            isGuest: review.isGuest,
            transactionId: review.transactionId,
            paidAt: review.paidAt,
            contact: {
                email: review.email || review.contactEmail || "",
                phone: review.contactPhone || "",
            },
            searchQuery: {
                adults: review.adult || 1,
                children: review.child || 0,
                infants: review.infant || 0,
                tripType: review.flight?.tripType || "oneway",
            },
            createdAt: review.createdAt,
        };
        return success(res, responseData, "Flight review retrieved successfully", 200);
    } catch (err) {
        logger.error("Error in getReviewFlightData:", err);
        return error(res, "Failed to retrieve flight review", 500, err.message);
    }
};

/**
 * Update review passenger and customer email details, and optionally capture Stripe payment.
 * PUT /api/flights/review-flight/:id
 */
const updateReviewFlightData = async (req, res) => {
    try {
        const { id } = req.params;
        const { passengers, contact, email, transactionId, paymentIntentId } = req.body;
        if (!id) {
            return error(res, "Review ID is required", 400);
        }

        const review = await FlightBookings.findById(id);
        if (!review) {
            return error(res, "Flight review not found", 404);
        }
        const wasPaid = review.status === "paid";

        if (Array.isArray(passengers) && passengers.length) {
            const cleanPassengers = passengers.map((p) => ({
                prefix: VALID_PREFIX.includes(p.prefix) ? p.prefix : "Mr",
                firstName: String(p.firstName || "").trim(),
                lastName: String(p.lastName || "").trim(),
                type: VALID_TYPE.includes(p.type) ? p.type : "adult",
            }));
            const invalid = cleanPassengers.find((p) => !p.firstName || !p.lastName);
            if (invalid) {
                return error(res, "Each passenger needs a first and last name", 400);
            }
            review.passengers = cleanPassengers;
        }

        // Customer email & guest user handling
        let user = null;
        const customerEmail = String(email || contact?.email || review.email || review.contactEmail || "")
            .trim()
            .toLowerCase();

        if (customerEmail) {
            review.email = customerEmail;
            review.contactEmail = customerEmail;

            user = await linkOrCreateGuestUser(customerEmail);
            if (user) {
                review.userId = user._id;
                review.isGuest = user.isGuest;
            }
        } else if (review.userId) {
            user = await User.findById(review.userId);
        }

        // Optional contact phone
        if (contact && contact.phone !== undefined) {
            review.contactPhone = String(contact.phone).trim();
        }

        // Stripe is confirmed server-to-server; browser-supplied IDs alone never
        // mark a booking paid. Razorpay uses its own signed verification endpoint.
        const pId = transactionId || paymentIntentId;
        if (pId && review.status !== "paid") {
            try {
                const capturedIntent = await captureStripePaymentIntent(pId, review);
                if (!capturedIntent || capturedIntent.status !== "succeeded") {
                    throw new Error("Stripe payment is not confirmed as captured");
                }
                review.status = "paid";
                review.transactionId = pId;
                review.paymentIntentId = pId;
                review.paymentProvider = "stripe";
                review.paymentMethod = "stripe";
                review.paymentCurrency = String(capturedIntent.currency || review.currency || "").toUpperCase();
                review.paymentCurrencyDecimals = Number(review.currencyDecimals ?? 2);
                review.chargedAmountMinor = Number(capturedIntent.amount_received || capturedIntent.amount);
                review.paidAt = new Date();

                // Generate verified Airline PNR upon payment confirmation
                if (!review.pnr) {
                    const { pnr, bookingReference } = await generateUniquePNR();
                    review.pnr = pnr;
                    review.bookingReference = bookingReference;
                    review.bookingId = bookingReference;
                }
            } catch (captureErr) {
                logger.error("Stripe capture failed during booking update:", captureErr);
                return error(res, "Stripe payment could not be verified or captured", 400);
            }
        } else if (review.status === "paid" && !review.pnr) {
            const { pnr, bookingReference } = await generateUniquePNR();
            review.pnr = pnr;
            review.bookingReference = bookingReference;
            review.bookingId = bookingReference;
        }

        await review.save();

        // Automatically dispatch booking confirmation email with PDF ticket upon payment confirmation
        if (pId && !wasPaid && review.status === "paid") {
            sendBookingConfirmationEmail(review).catch((mailErr) => {
                logger.error("[email] Automatic booking email delivery failed on update:", mailErr);
            });
        }

        const responseData = {
            id: review._id.toString(),
            pnr: review.pnr,
            bookingReference: review.bookingReference,
            bookingId: review.bookingId,
            flight: review.flight,
            passengers: review.passengers,
            totalPrice: review.totalPrice,
            currency: review.currency,
            status: review.status,
            email: review.email,
            isGuest: review.isGuest,
            transactionId: review.transactionId,
            paidAt: review.paidAt,
            contact: {
                email: review.email,
                phone: review.contactPhone,
            },
            searchQuery: {
                adults: review.adult,
                children: review.child,
                infants: review.infant,
                tripType: review.flight?.tripType || "oneway",
            },
            auth: user
                ? {
                      token: signCustomerToken(user),
                      user: {
                          id: user._id.toString(),
                          email: user.email,
                          isGuest: user.isGuest,
                          role: user.role,
                      },
                  }
                : null,
            createdAt: review.createdAt,
            updatedAt: review.updatedAt,
        };
        return success(res, responseData, "Flight review updated successfully", 200);
    } catch (err) {
        logger.error("Error in updateReviewFlightData:", err);
        return error(res, "Failed to update flight review", 500, err.message);
    }
};

/**
 * Customer Booking Details Endpoint.
 * Supports lookup by:
 * - pnr (e.g., 8K3P2Q)
 * - bookingReference (e.g., DF-8K3P2Q)
 * - bookingId
 * - MongoDB _id
 *
 * GET /api/flights/booking/:identifier
 * POST /api/flights/booking-details
 */
const getBookingDetails = async (req, res) => {
    try {
        const identifier =
            req.params?.identifier ||
            req.body?.bookingId ||
            req.body?.bookingReference ||
            req.body?.pnr ||
            req.body?.id;

        if (!identifier) {
            return error(res, "Booking reference, PNR, or ID is required", 400);
        }

        const trimmed = String(identifier).trim();
        const upper = trimmed.toUpperCase();
        const isObjectId = mongoose.Types.ObjectId.isValid(trimmed) && trimmed.length === 24;

        const orConditions = [
            { pnr: upper },
            { bookingReference: upper },
            { bookingId: upper },
            { bookingId: trimmed },
        ];
        if (isObjectId) {
            orConditions.push({ _id: trimmed });
        }

        const booking = await FlightBookings.findOne({ $or: orConditions }).populate("userId", "name email isGuest");
        if (!booking) {
            return error(res, "Flight booking not found. Please verify your reference or PNR.", 404);
        }

        // Only confirmed & paid reservations have a valid verified PNR
        if (booking.status !== "paid" && booking.status !== "confirmed") {
            return error(
                res,
                "This flight reservation is pending payment or was abandoned. A verified airline PNR is only issued for confirmed bookings.",
                400
            );
        }

        const responseData = {
            id: booking._id.toString(),
            pnr: booking.pnr || "",
            bookingReference: booking.bookingReference || "",
            bookingId: booking.bookingId || booking.bookingReference || "",
            status: booking.status,
            totalPrice: booking.totalPrice,
            currency: booking.currency,
            currencyDecimals: booking.currencyDecimals,
            perPassengerAmountMinor: booking.perPassengerAmountMinor,
            totalPriceMinor: booking.totalPriceMinor,
            passengerCount: booking.passengerCount,
            paymentCurrency: booking.paymentCurrency,
            paymentCurrencyDecimals: booking.paymentCurrencyDecimals,
            chargedAmountMinor: booking.chargedAmountMinor,
            exchangeRate: booking.exchangeRate,
            exchangeRateDate: booking.exchangeRateDate,
            exchangeRateSource: booking.exchangeRateSource,
            exchangeRateMarginPercent: booking.exchangeRateMarginPercent,
            email: booking.email || booking.contactEmail || "",
            isGuest: booking.isGuest,
            user: booking.userId
                ? {
                      id: booking.userId._id,
                      name: booking.userId.name,
                      email: booking.userId.email,
                      isGuest: booking.userId.isGuest,
                  }
                : null,
            flight: booking.flight,
            searchData: booking.searchData || {},
            passengers: booking.passengers,
            adult: booking.adult,
            child: booking.child,
            infant: booking.infant,
            transactionId: booking.transactionId,
            paymentMethod: booking.paymentMethod || "online",
            paidAt: booking.paidAt,
            createdAt: booking.createdAt,
            updatedAt: booking.updatedAt,
        };

        return success(res, responseData, "Flight booking details retrieved successfully", 200);
    } catch (err) {
        logger.error("Error in getBookingDetails:", err);
        return error(res, "Failed to retrieve booking details", 500, err.message);
    }
};

/**
 * Download Flight Ticket / Booking PDF
 * GET /api/flights/booking/:identifier/pdf
 * GET /api/flights/download-ticket/:identifier
 * POST /api/flights/download-ticket
 */
const downloadBookingPdf = async (req, res) => {
    try {
        const identifier =
            req.params?.identifier ||
            req.body?.bookingId ||
            req.body?.bookingReference ||
            req.body?.pnr ||
            req.body?.id;

        if (!identifier) {
            return error(res, "Booking reference, PNR, or ID is required", 400);
        }

        const trimmed = String(identifier).trim();
        const upper = trimmed.toUpperCase();
        const isObjectId = mongoose.Types.ObjectId.isValid(trimmed) && trimmed.length === 24;

        const orConditions = [
            { pnr: upper },
            { bookingReference: upper },
            { bookingId: upper },
            { bookingId: trimmed },
        ];
        if (isObjectId) {
            orConditions.push({ _id: trimmed });
        }

        const booking = await FlightBookings.findOne({ $or: orConditions });
        if (!booking) {
            return error(res, "Flight booking not found.", 404);
        }

        if (booking.status !== "paid" && booking.status !== "confirmed") {
            return error(
                res,
                "Ticket cannot be downloaded. This reservation has not been confirmed or payment is pending.",
                400
            );
        }

        const pdfBuffer = await generateTicketPdfBuffer(booking);
        const filename = `${booking.bookingReference || booking.bookingId || "FLIGHT"}_ITINERARY.pdf`;

        res.setHeader("Content-Type", "application/pdf");
        res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
        res.setHeader("Access-Control-Expose-Headers", "Content-Disposition");
        res.setHeader("Content-Length", pdfBuffer.length);
        return res.send(pdfBuffer);
    } catch (err) {
        logger.error("Error in downloadBookingPdf:", err);
        return error(res, "Failed to generate ticket PDF", 500, err.message);
    }
};

/**
 * Resend booking confirmation email with PDF ticket attachment.
 * POST /api/flights/booking/:identifier/resend-email
 * POST /api/flights/resend-email
 */
const resendBookingEmail = async (req, res) => {
    try {
        const identifier =
            req.params?.identifier ||
            req.body?.bookingId ||
            req.body?.bookingReference ||
            req.body?.pnr ||
            req.body?.id;

        if (!identifier) {
            return error(res, "Booking reference, PNR, or ID is required", 400);
        }

        const trimmed = String(identifier).trim();
        const upper = trimmed.toUpperCase();
        const isObjectId = mongoose.Types.ObjectId.isValid(trimmed) && trimmed.length === 24;

        const orConditions = [
            { pnr: upper },
            { bookingReference: upper },
            { bookingId: upper },
            { bookingId: trimmed },
        ];
        if (isObjectId) {
            orConditions.push({ _id: trimmed });
        }

        const booking = await FlightBookings.findOne({ $or: orConditions });
        if (!booking) {
            return error(res, "Flight booking not found.", 404);
        }

        if (booking.status !== "paid" && booking.status !== "confirmed") {
            return error(
                res,
                "Confirmation email cannot be sent for unpaid or draft reservations.",
                400
            );
        }

        // Allow updating destination email if requested
        const targetEmail = req.body?.email ? String(req.body.email).trim().toLowerCase() : null;
        if (targetEmail && targetEmail.includes("@")) {
            booking.email = targetEmail;
            booking.contactEmail = targetEmail;
            await booking.save();
        }

        const recipient = booking.email || booking.contactEmail;
        if (!recipient) {
            return error(res, "No customer email address on this booking.", 400);
        }

        const mailResult = await sendBookingConfirmationEmail(booking);
        return success(
            res,
            { sentTo: recipient, messageId: mailResult?.messageId },
            `Booking confirmation email sent successfully to ${recipient}`,
            200
        );
    } catch (err) {
        logger.error("Error in resendBookingEmail:", err);
        return error(res, "Failed to send confirmation email", 500, err.message);
    }
};

module.exports = {
    reviewFlightData,
    getReviewFlightData,
    updateReviewFlightData,
    getBookingDetails,
    downloadBookingPdf,
    resendBookingEmail,
};
