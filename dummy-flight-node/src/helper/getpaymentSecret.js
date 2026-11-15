const Stripe = require("stripe");
const config = require("../config");
const logger = require("../config/logger");
const { success, error } = require("./ApiResponse");
const FlightBookings = require("../models/flights/flightReview");

const stripe = config.STRIPE_SECRET_KEY ? new Stripe(config.STRIPE_SECRET_KEY) : null;

/**
 * Generate Stripe clientSecret for two-step payment (Authorize & Capture).
 * Matches Dahrtours getPaymentSecretFn structure + server-side review price verification.
 * POST /api/flights/get-payment-secret
 * Payload: { reviewId, totalPrice, currency }
 */
const getPaymentSecretFn = async (req, res) => {
    let { totalPrice, currency, reviewId } = req.body;

    try {
        if (!stripe) return error(res, "Stripe is not configured on the server", 503);
        if (!reviewId) return error(res, "A server-created booking review is required", 400);
        // Always derive the amount from the server-side booking record.
        {
            const review = await FlightBookings.findById(reviewId);
            if (!review) {
                return error(res, "Flight review record not found", 404);
            }
            if (review.status === "paid") {
                return error(res, "This flight reservation has already been paid", 400);
            }
            totalPrice = review.totalPrice;
            currency = review.currency || currency || "USD";
        }

        totalPrice = parseFloat(totalPrice);
        if (!Number.isFinite(totalPrice) || totalPrice <= 0) {
            return error(res, "Invalid total price for payment", 400);
        }

        const curr = String(currency || "USD").toLowerCase();

        // Create PaymentIntent with capture_method: "manual" (Exact Dahrtours structure)
        const paymentIntent = await stripe.paymentIntents.create({
            amount: Math.round(totalPrice * 100),
            currency: curr,
            capture_method: "manual",
            automatic_payment_methods: { enabled: true },
            metadata: {
                reviewId: String(reviewId || ""),
            },
        });

        // Link payment intent ID to review document
        await FlightBookings.findByIdAndUpdate(reviewId, {
            paymentIntentId: paymentIntent.id,
            transactionId: paymentIntent.id,
            paymentProvider: "stripe",
        });

        return success(
            res,
            {
                clientSecret: paymentIntent.client_secret,
                paymentIntentId: paymentIntent.id,
                amount: totalPrice,
                currency: curr.toUpperCase(),
            },
            "Payment secret generated successfully",
            200
        );
    } catch (err) {
        logger.error("getPaymentSecretFn error:", err);
        const errMsg =
            err?.raw?.code === "amount_too_small"
                ? "This amount is too low for the selected payment method. Please choose a different payment method."
                : err.message || "Failed to generate payment secret";
        return error(res, errMsg, 400, err.message);
    }
};

/**
 * Capture a PaymentIntent (e.g. after flight booking success).
 * paymentIntentId = reqData.transactionId
 */
const captureStripePaymentIntent = async (paymentIntentId, review) => {
    if (!paymentIntentId) return null;
    if (!stripe || !review) throw new Error("Stripe verification is not configured");
    if (review.paymentIntentId !== paymentIntentId) throw new Error("Payment intent does not belong to this booking");
    const intent = await stripe.paymentIntents.retrieve(paymentIntentId);
    const expectedAmount = Math.round(Number(review.totalPrice) * 100);
    if (intent.metadata?.reviewId !== review._id.toString() || intent.amount !== expectedAmount ||
        String(intent.currency).toUpperCase() !== String(review.currency).toUpperCase()) {
        throw new Error("Payment intent does not match the booking");
    }
    if (intent.status === "succeeded") return intent;
    if (intent.status !== "requires_capture") throw new Error("Stripe payment is not authorized for capture");
    return stripe.paymentIntents.capture(paymentIntentId);
};

module.exports = {
    getPaymentSecretFn,
    captureStripePaymentIntent,
};
