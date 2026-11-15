const jwt = require("jsonwebtoken");
const config = require("../../config");
const User = require("../../models/user/user");
const FlightBookings = require("../../models/flights/flightReview");
const { success, error } = require("../../helper/ApiResponse");
const logger = require("../../config/logger");

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Sign in or authenticate customer using email only.
 * POST /api/user/login
 */
const emailLogin = async (req, res) => {
    try {
        const rawEmail = String(req.body?.email || "").trim().toLowerCase();
        if (!rawEmail || !EMAIL_RE.test(rawEmail)) {
            return error(res, "Please provide a valid email address.", 400);
        }

        let user = await User.findOne({ email: rawEmail });
        if (!user) {
            user = await User.create({
                email: rawEmail,
                name: rawEmail.split("@")[0],
                isGuest: true,
                role: "user",
                status: "active",
                bookingsCount: 0,
            });
        }

        const token = jwt.sign(
            { sub: user._id.toString(), email: user.email, role: user.role || "user" },
            config.jwtSecret,
            { expiresIn: "30d" }
        );

        const responseData = {
            token,
            user: {
                id: user._id.toString(),
                email: user.email,
                isGuest: user.isGuest,
                role: user.role,
                bookingsCount: user.bookingsCount,
            },
        };

        return success(res, responseData, "Signed in successfully", 200);
    } catch (err) {
        logger.error("Error in emailLogin:", err);
        return error(res, "Failed to sign in with email", 500, err.message);
    }
};

/**
 * Get logged-in customer profile.
 * GET /api/user/me
 */
const getMe = async (req, res) => {
    try {
        const user = req.user;
        const responseData = {
            id: user._id.toString(),
            email: user.email,
            isGuest: user.isGuest,
            role: user.role,
            bookingsCount: user.bookingsCount,
            createdAt: user.createdAt,
        };
        return success(res, responseData, "Customer profile retrieved", 200);
    } catch (err) {
        logger.error("Error in getMe:", err);
        return error(res, "Failed to get user profile", 500, err.message);
    }
};

/**
 * Get all flight bookings for the logged-in customer.
 * GET /api/user/bookings
 */
const getMyBookings = async (req, res) => {
    try {
        const user = req.user;
        const bookings = await FlightBookings.find({
            $or: [{ userId: user._id }, { email: user.email }, { contactEmail: user.email }],
        }).sort({ createdAt: -1 });

        const formatted = bookings.map((b) => ({
            id: b._id.toString(),
            pnr: b.pnr,
            bookingReference: b.bookingReference,
            bookingId: b.bookingId || b.bookingReference,
            status: b.status,
            flight: b.flight,
            passengers: b.passengers,
            totalPrice: b.totalPrice,
            currency: b.currency,
            currencyDecimals: b.currencyDecimals,
            paymentCurrency: b.paymentCurrency,
            paymentCurrencyDecimals: b.paymentCurrencyDecimals,
            chargedAmountMinor: b.chargedAmountMinor,
            exchangeRate: b.exchangeRate,
            exchangeRateDate: b.exchangeRateDate,
            exchangeRateSource: b.exchangeRateSource,
            email: b.email || b.contactEmail,
            transactionId: b.transactionId,
            paidAt: b.paidAt,
            createdAt: b.createdAt,
        }));

        return success(res, formatted, "Customer bookings retrieved", 200);
    } catch (err) {
        logger.error("Error in getMyBookings:", err);
        return error(res, "Failed to get customer bookings", 500, err.message);
    }
};

module.exports = {
    emailLogin,
    getMe,
    getMyBookings,
};
