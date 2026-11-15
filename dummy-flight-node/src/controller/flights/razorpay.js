const axios = require("axios");
const crypto = require("crypto");
const mongoose = require("mongoose");
const config = require("../../config");
const logger = require("../../config/logger");
const { success, error } = require("../../helper/ApiResponse");
const FlightBookings = require("../../models/flights/flightReview");
const Currency = require("../../models/pricing/currency");
const PaymentAttempt = require("../../models/payments/paymentAttempt");
const PaymentQuote = require("../../models/payments/paymentQuote");
const RazorpayWebhookEvent = require("../../models/payments/razorpayWebhookEvent");
const { toMinor } = require("../../helper/money");

const razorpayRequest = (method, path, data) => axios({
  method,
  url: `https://api.razorpay.com/v1${path}`,
  data,
  auth: { username: config.razorpay.keyId, password: config.razorpay.keySecret },
  timeout: 15000,
  headers: { "Content-Type": "application/json" },
});

const safeEqualHex = (expected, actual) => {
  if (!/^[a-f0-9]{64}$/i.test(String(expected || "")) || !/^[a-f0-9]{64}$/i.test(String(actual || ""))) return false;
  return crypto.timingSafeEqual(Buffer.from(expected, "hex"), Buffer.from(actual, "hex"));
};

const expectedCheckoutSignature = (orderId, paymentId) => crypto
  .createHmac("sha256", config.razorpay.keySecret)
  .update(`${orderId}|${paymentId}`)
  .digest("hex");

const expectedWebhookSignature = (rawBody) => crypto
  .createHmac("sha256", config.razorpay.webhookSecret)
  .update(rawBody)
  .digest("hex");

const minorAmountForReview = (review) => {
  if (Number.isSafeInteger(review.totalPriceMinor) && review.totalPriceMinor > 0) return review.totalPriceMinor;
  return toMinor(review.totalPrice, Number(review.currencyDecimals ?? 2));
};

const convertMinorAmount = (sourceMinor, sourceDecimals, rate, targetDecimals, marginPercent = 0) => {
  if (!Number.isSafeInteger(sourceMinor) || sourceMinor <= 0 ||
      !Number.isInteger(sourceDecimals) || sourceDecimals < 0 || sourceDecimals > 4 ||
      !Number.isInteger(targetDecimals) || targetDecimals < 0 || targetDecimals > 4 ||
      !Number.isFinite(rate) || rate <= 0 || !Number.isFinite(marginPercent) || marginPercent < 0) {
    throw new Error("Invalid currency conversion values");
  }
  const adjustedRate = rate * (1 + marginPercent / 100);
  const convertedMinor = Math.round((sourceMinor / (10 ** sourceDecimals)) * adjustedRate * (10 ** targetDecimals));
  if (!Number.isSafeInteger(convertedMinor) || convertedMinor <= 0) throw new Error("Invalid converted amount");
  return { rate: adjustedRate, amountMinor: convertedMinor };
};

const serializeOrder = (attempt, review) => ({
  attemptId: attempt._id.toString(),
  orderId: attempt.razorpayOrderId,
  keyId: config.razorpay.keyId,
  amount: attempt.amount,
  currency: attempt.currency,
  customer: { email: review.email || review.contactEmail || "" },
});

const createOrderForReview = async (review, paymentCurrency, paymentAmountMinor, metadata = {}) => {
  if (!config.razorpay.keyId || !config.razorpay.keySecret) throw new Error("Razorpay is not configured on the server");
  const paymentCurrencyInfo = await Currency.findOne({ code: paymentCurrency, status: "active" }).lean();
  if (!paymentCurrencyInfo) throw new Error("Payment currency is not configured as active");
  const active = await PaymentAttempt.findOne({ reviewId: review._id, active: true });
  if (active) {
    const sameQuote = String(active.quoteId || "") === String(metadata.quoteId || "");
    if (["created", "authorized"].includes(active.status) && active.currency === paymentCurrency && active.amount === paymentAmountMinor && sameQuote) {
      return { order: serializeOrder(active, review), reused: true };
    }
    const conflict = new Error("A payment order is already being created or is pending");
    conflict.statusCode = 409;
    throw conflict;
  }
  if (!Number.isSafeInteger(paymentAmountMinor) || paymentAmountMinor <= 0) throw new Error("Invalid payment amount");

  let attempt;
  try {
    attempt = await PaymentAttempt.create({
      reviewId: review._id,
      provider: "razorpay",
      receipt: `df_${new mongoose.Types.ObjectId().toString()}`,
      amount: paymentAmountMinor,
      currency: paymentCurrency,
      currencyDecimals: paymentCurrencyInfo.decimals,
      pricingCurrency: review.currency,
      pricingAmountMinor: minorAmountForReview(review),
      perPassengerAmountMinor: review.perPassengerAmountMinor || 0,
      passengerCount: review.passengerCount || 1,
      ...metadata,
    });
    const response = await razorpayRequest("post", "/orders", {
      amount: paymentAmountMinor,
      currency: paymentCurrency,
      receipt: attempt.receipt,
      notes: { attemptId: attempt._id.toString(), reviewId: review._id.toString() },
    });
    attempt.razorpayOrderId = response.data.id;
    attempt.status = "created";
    await attempt.save();
    return { order: serializeOrder(attempt, review), reused: false };
  } catch (err) {
    if (attempt && attempt.status === "creating" && err.response?.status) {
      attempt.status = "failed";
      attempt.active = false;
      await attempt.save().catch(() => {});
    }
    if (err.code === 11000) {
      const conflict = new Error("A payment attempt already exists for this booking");
      conflict.statusCode = 409;
      throw conflict;
    }
    throw err;
  }
};

const createInrQuote = async (review) => {
  const sourceCurrency = String(review.currency || "").toUpperCase();
  const sourceInfo = await Currency.findOne({ code: sourceCurrency, status: "active" }).lean();
  const inrInfo = await Currency.findOne({ code: "INR", status: "active" }).lean();
  if (!sourceInfo || !inrInfo || sourceCurrency === "INR") throw new Error("INR fallback is unavailable for this booking");

  const sourceAmountMinor = minorAmountForReview(review);
  const response = await axios.get(`https://api.frankfurter.dev/v2/rate/${sourceCurrency}/INR`, { timeout: 8000 });
  const baseRate = Number(response.data?.rate);
  const rateDate = String(response.data?.date || "");
  if (!Number.isFinite(baseRate) || baseRate <= 0 || !/^\d{4}-\d{2}-\d{2}$/.test(rateDate)) {
    throw new Error("The exchange rate provider returned an invalid quote");
  }
  const marginPercent = Math.max(0, Number(config.fx.marginPercent) || 0);
  const conversion = convertMinorAmount(sourceAmountMinor, sourceInfo.decimals, baseRate, inrInfo.decimals, marginPercent);
  const { rate, amountMinor: paymentAmountMinor } = conversion;
  if (!Number.isSafeInteger(paymentAmountMinor) || paymentAmountMinor < 100) {
    throw new Error("Converted INR amount is below Razorpay's minimum");
  }
  const expiresAt = new Date(Date.now() + config.fx.quoteTtlMinutes * 60 * 1000);
  const quote = await PaymentQuote.create({
    reviewId: review._id,
    sourceCurrency,
    sourceAmountMinor,
    paymentCurrency: "INR",
    paymentAmountMinor,
    rate,
    rateDate,
    rateSource: "Frankfurter (central-bank reference rates)",
    marginPercent,
    expiresAt,
  });
  return {
    id: quote._id.toString(),
    sourceCurrency,
    sourceAmountMinor,
    sourceDecimals: sourceInfo.decimals,
    paymentCurrency: "INR",
    paymentAmountMinor,
    paymentAmount: paymentAmountMinor / (10 ** inrInfo.decimals),
    paymentDecimals: inrInfo.decimals,
    rate,
    rateDate,
    rateSource: quote.rateSource,
    marginPercent,
    expiresAt,
  };
};

const prepareRazorpayPayment = async (req, res) => {
  const { reviewId } = req.body || {};
  if (!mongoose.Types.ObjectId.isValid(reviewId)) return error(res, "A valid reviewId is required", 400);
  try {
    const review = await FlightBookings.findById(reviewId);
    if (!review) return error(res, "Flight review record not found", 404);
    if (review.status !== "pending") return error(res, "Only pending bookings can be paid", 409);
    const pricingCurrency = String(review.currency || "").toUpperCase();
    const nativeEnabled = config.razorpay.supportedCurrencies.includes(pricingCurrency);
    if (nativeEnabled) {
      const currencyInfo = await Currency.findOne({ code: pricingCurrency, status: "active" }).lean();
      if (!currencyInfo) return error(res, "Booking currency is not configured as active", 400);
      const result = await createOrderForReview(review, pricingCurrency, minorAmountForReview(review));
      return success(res, { mode: "native", order: result.order }, "Razorpay order prepared");
    }
    const quote = await createInrQuote(review);
    return success(res, { mode: "inr-fallback", quote }, "INR conversion quote prepared");
  } catch (err) {
    const providerCode = err.response?.data?.error?.code;
    if (providerCode === "BAD_REQUEST_INVALID_CURRENCY") {
      try {
        const review = await FlightBookings.findById(reviewId);
        if (!review || review.currency === "INR") throw err;
        const quote = await createInrQuote(review);
        return success(res, { mode: "inr-fallback", quote }, "INR conversion quote prepared");
      } catch (quoteError) {
        logger.error("Razorpay fallback quote error:", quoteError.message || quoteError);
        return error(res, "Could not prepare a conversion quote. Please retry later.", 502);
      }
    }
    if (err.statusCode) return error(res, err.message, err.statusCode);
    logger.error("prepareRazorpayPayment error:", err.message || err);
    return error(res, "Could not prepare Razorpay payment", 502);
  }
};

const createRazorpayOrder = async (req, res) => {
  const { reviewId, quoteId } = req.body || {};
  if (!mongoose.Types.ObjectId.isValid(reviewId)) return error(res, "A valid reviewId is required", 400);
  let quote = null;
  try {
    const review = await FlightBookings.findById(reviewId);
    if (!review) return error(res, "Flight review record not found", 404);
    if (review.status !== "pending") return error(res, "Only pending bookings can be paid", 409);
    if (quoteId && !mongoose.Types.ObjectId.isValid(quoteId)) return error(res, "Invalid conversion quote", 400);

    // If the client retries after the order was created but before it received
    // the response, return the same order even though its quote is now marked
    // used. Never substitute an order created from a different quote.
    if (quoteId) {
      const existing = await PaymentAttempt.findOne({ reviewId: review._id, quoteId, active: true });
      if (existing && ["created", "authorized"].includes(existing.status)) {
        return success(res, serializeOrder(existing, review), "Razorpay order created", 200);
      }
    }

    let paymentCurrency = String(review.currency || "").toUpperCase();
    let paymentAmountMinor = minorAmountForReview(review);
    const metadata = {};
    if (quoteId) {
      quote = await PaymentQuote.findOne({ _id: quoteId, reviewId, status: "pending" });
      if (!quote) return error(res, "Conversion quote could not be found. Please request a new one.", 410);
      if (quote.expiresAt.getTime() <= Date.now()) {
        quote.status = "expired";
        await quote.save();
        return error(res, "Conversion quote expired. Please review the updated quote.", 410);
      }
      if (quote.sourceCurrency !== review.currency || quote.sourceAmountMinor !== minorAmountForReview(review)) {
        return error(res, "Booking price changed. Please request a new conversion quote.", 409);
      }
      paymentCurrency = quote.paymentCurrency;
      paymentAmountMinor = quote.paymentAmountMinor;
      Object.assign(metadata, {
        quoteId: quote._id,
        exchangeRate: quote.rate,
        exchangeRateDate: quote.rateDate,
        exchangeRateSource: quote.rateSource,
        exchangeRateMarginPercent: quote.marginPercent,
      });
    } else if (!config.razorpay.supportedCurrencies.includes(paymentCurrency)) {
      return error(res, "Confirm the INR conversion quote before continuing", 409);
    }

    const result = await createOrderForReview(review, paymentCurrency, paymentAmountMinor, metadata);
    if (quote && !result.reused) {
      quote.status = "used";
      await quote.save();
    }
    return success(res, result.order, "Razorpay order created", result.reused ? 200 : 201);
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    if (err.code === 11000) return error(res, "A payment attempt already exists for this booking", 409);
    logger.error("createRazorpayOrder error:", err.message || err);
    return error(res, "Could not create Razorpay order", 502);
  }
};

const completeCapturedPayment = async (attempt, payment) => {
  if (!payment || payment.status !== "captured") throw new Error("Payment has not been captured");
  if (payment.order_id !== attempt.razorpayOrderId || Number(payment.amount) !== attempt.amount ||
      String(payment.currency).toUpperCase() !== attempt.currency) {
    throw new Error("Captured payment does not match the stored order");
  }

  attempt.razorpayPaymentId = payment.id;
  attempt.status = "captured";
  attempt.active = false;
  await attempt.save();

  const review = await FlightBookings.findById(attempt.reviewId);
  if (!review) throw new Error("Booking record for payment was not found");
  if (review.status === "paid") return review;
  if (review.status !== "pending") throw new Error("Booking is no longer payable");

  const { pnr, bookingReference } = await require("../../helper/pnrGenerator").generateUniquePNR();
  const updated = await FlightBookings.findOneAndUpdate(
    { _id: attempt.reviewId, status: "pending" },
    {
      $set: {
        status: "paid",
        transactionId: payment.id,
        paymentProvider: "razorpay",
        paymentMethod: "razorpay",
        razorpayOrderId: attempt.razorpayOrderId,
        razorpayPaymentId: payment.id,
        paymentCurrency: attempt.currency,
        paymentCurrencyDecimals: attempt.currencyDecimals,
        chargedAmountMinor: attempt.amount,
        exchangeRate: attempt.exchangeRate,
        exchangeRateDate: attempt.exchangeRateDate,
        exchangeRateSource: attempt.exchangeRateSource,
        exchangeRateMarginPercent: attempt.exchangeRateMarginPercent,
        paidAt: new Date(),
        pnr,
        bookingReference,
        bookingId: bookingReference,
      },
    },
    { new: true }
  );
  if (updated) {
    const { sendBookingConfirmationEmail } = require("../../helper/email");
    sendBookingConfirmationEmail(updated).catch((mailErr) => logger.error("Razorpay confirmation email failed:", mailErr.message));
    return updated;
  }
  const latest = await FlightBookings.findById(attempt.reviewId);
  if (!latest || latest.status !== "paid") throw new Error("Booking payment state could not be finalized");
  return latest;
};

const verifyRazorpayPayment = async (req, res) => {
  const { attemptId, orderId, paymentId, signature } = req.body || {};
  if (!config.razorpay.keyId || !config.razorpay.keySecret) return error(res, "Razorpay is not configured", 503);
  if (!mongoose.Types.ObjectId.isValid(attemptId) || !orderId || !paymentId || !signature) {
    return error(res, "Missing Razorpay payment verification fields", 400);
  }
  try {
    const attempt = await PaymentAttempt.findOne({ _id: attemptId, razorpayOrderId: orderId, provider: "razorpay" });
    if (!attempt) return error(res, "Payment order does not match this checkout", 404);
    if (!safeEqualHex(expectedCheckoutSignature(orderId, paymentId), signature)) {
      return error(res, "Razorpay signature verification failed", 400);
    }
    const response = await razorpayRequest("get", `/payments/${encodeURIComponent(paymentId)}`);
    const payment = response.data;
    if (payment.order_id !== attempt.razorpayOrderId || Number(payment.amount) !== attempt.amount ||
        String(payment.currency).toUpperCase() !== attempt.currency) {
      return error(res, "Razorpay payment details do not match the order", 400);
    }
    if (payment.status === "authorized") {
      attempt.status = "authorized";
      await attempt.save();
      return success(res, { status: "processing" }, "Payment is authorized and awaiting capture", 202);
    }
    if (payment.status !== "captured") return error(res, "Payment has not been captured", 402);
    const booking = await completeCapturedPayment(attempt, payment);
    return success(res, {
      status: booking.status,
      id: booking._id.toString(),
      pnr: booking.pnr,
      bookingReference: booking.bookingReference,
    }, "Payment verified and booking confirmed", 200);
  } catch (err) {
    logger.error("verifyRazorpayPayment error:", err.message || err);
    return error(res, err.message || "Could not verify Razorpay payment", 502);
  }
};

const handleRazorpayWebhook = async (req, res) => {
  if (!config.razorpay.webhookSecret) return res.status(503).send("Webhook secret is not configured");
  const rawBody = req.rawBody;
  const signature = req.get("X-Razorpay-Signature");
  const eventId = req.get("x-razorpay-event-id");
  if (!Buffer.isBuffer(rawBody) || !safeEqualHex(expectedWebhookSignature(rawBody), signature)) {
    return res.status(400).send("Invalid webhook signature");
  }
  if (!eventId) return res.status(400).send("Missing webhook event id");

  let payload;
  try { payload = JSON.parse(rawBody.toString("utf8")); }
  catch { return res.status(400).send("Invalid webhook payload"); }

  let event;
  try {
    event = await RazorpayWebhookEvent.findOneAndUpdate(
      { eventId },
      { $setOnInsert: { eventId, type: payload.event || "unknown", payload, status: "received" } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    if (event.status === "processed") return res.status(200).send("ok");
    const entity = payload.payload?.payment?.entity;
    if (entity?.order_id && entity?.status === "captured" && ["payment.captured", "order.paid"].includes(payload.event)) {
      const attempt = await PaymentAttempt.findOne({ razorpayOrderId: entity.order_id, provider: "razorpay" });
      if (!attempt) throw new Error("No payment attempt matches the captured order");
      await completeCapturedPayment(attempt, entity);
    } else if (entity?.order_id && entity?.status === "failed" && payload.event === "payment.failed") {
      await PaymentAttempt.findOneAndUpdate(
        { razorpayOrderId: entity.order_id, status: { $ne: "captured" } },
        { $set: { status: "failed", active: false } }
      );
    }
    event.status = "processed";
    event.processedAt = new Date();
    event.error = "";
    await event.save();
    return res.status(200).send("ok");
  } catch (err) {
    if (event) {
      event.status = "failed";
      event.error = String(err.message || "processing failed").slice(0, 500);
      await event.save().catch(() => {});
    }
    logger.error("Razorpay webhook processing error:", err.message || err);
    return res.status(500).send("Webhook processing failed");
  }
};

module.exports = { prepareRazorpayPayment, createRazorpayOrder, verifyRazorpayPayment, handleRazorpayWebhook, convertMinorAmount };
