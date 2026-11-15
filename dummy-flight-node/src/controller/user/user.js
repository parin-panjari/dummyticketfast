const jwt = require("jsonwebtoken");
const config = require("../../config");
const User = require("../../models/user/user");
const FlightBookings = require("../../models/flights/flightReview");
const { success, error } = require("../../helper/ApiResponse");
const logger = require("../../config/logger");
const { generateOtp, hashOtp, compareOtp } = require("../../helper/otp");
const { sendCustomerOtpEmail } = require("../../helper/email");
const { generateTicketPdfBuffer } = require("../../helper/ticketPdf");

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const OTP_COOLDOWN_MS = config.otp.resendCooldownSec * 1000;
const OTP_LIFETIME_MS = config.otp.expMinutes * 60 * 1000;
const CUSTOMER_SESSION_DAYS = 7;

const publicCustomer = (user) => ({
  id: user._id.toString(),
  name: user.name,
  email: user.email,
  isGuest: user.isGuest,
  role: user.role,
  bookingsCount: user.bookingsCount,
});

const requestOtp = async (req, res, registration = false) => {
  try {
    const email = String(req.body?.email || "").trim().toLowerCase();
    const name = String(req.body?.name || "").trim().replace(/\s+/g, " ");
    if (!EMAIL_RE.test(email)) return error(res, "Please provide a valid email address.", 400);
    if (registration && (!name || name.length > 80)) {
      return error(res, "Please enter your name (up to 80 characters).", 400);
    }

    let user = await User.findOne({ email }).select(
      "+customerOtpHash +customerOtpExpiresAt +customerOtpAttempts +customerOtpLastSentAt +pendingCustomerName"
    );
    if (!user) {
      user = await User.create({
        email,
        name: registration ? name : email.split("@")[0],
        pendingCustomerName: registration ? name : "",
        isGuest: !registration,
        role: "user",
        status: "active",
        bookingsCount: 0,
      });
      // New model instances contain select:false fields already; reload them to
      // keep this handler consistent with existing-user OTP requests.
      user = await User.findById(user._id).select(
        "+customerOtpHash +customerOtpExpiresAt +customerOtpAttempts +customerOtpLastSentAt +pendingCustomerName"
      );
    }

    // Keep the response generic for registered and unregistered email addresses.
    if (!user || user.status !== "active") {
      return success(res, { otpRequired: true, email }, "If the address can sign in, a code will be sent.", 200);
    }
    if (user.customerOtpLastSentAt && Date.now() - user.customerOtpLastSentAt.getTime() < OTP_COOLDOWN_MS) {
      return error(res, "Please wait before requesting another code.", 429);
    }

    const otp = generateOtp(config.otp.length);
    user.customerOtpHash = await hashOtp(otp);
    user.customerOtpExpiresAt = new Date(Date.now() + OTP_LIFETIME_MS);
    user.customerOtpAttempts = 0;
    user.customerOtpLastSentAt = new Date();
    if (registration && (user.isGuest || user.isNew)) user.pendingCustomerName = name;
    await user.save();

    let delivery;
    try {
      delivery = config.env === "test" ? { skipped: true } : await sendCustomerOtpEmail(email, otp);
    } catch (sendErr) {
      user.customerOtpHash = null;
      user.customerOtpExpiresAt = null;
      await user.save();
      logger.error("Customer OTP email delivery failed:", sendErr.message);
      return error(res, "Could not send the verification code. Please try again.", 502);
    }

    if (delivery?.skipped && config.env === "production") {
      user.customerOtpHash = null;
      user.customerOtpExpiresAt = null;
      await user.save();
      return error(res, "Email delivery is not configured. Please contact support.", 503);
    }

    // Local-only convenience for development when outbound email is disabled.
    const devOtp = config.env !== "production" && delivery?.skipped ? otp : undefined;
    return success(
      res,
      { otpRequired: true, email, ...(devOtp ? { devOtp } : {}) },
      "If the address can sign in, a verification code has been sent.",
      200
    );
  } catch (err) {
    logger.error("Customer OTP request failed:", err);
    return error(res, "Could not start sign-in. Please try again.", 500);
  }
};

const requestLoginOtp = (req, res) => requestOtp(req, res, false);
const requestRegistrationOtp = (req, res) => requestOtp(req, res, true);

const verifyCustomerOtp = async (req, res) => {
  try {
    const email = String(req.body?.email || "").trim().toLowerCase();
    const otp = String(req.body?.otp || "").trim();
    if (!EMAIL_RE.test(email) || !new RegExp(`^\\d{${config.otp.length}}$`).test(otp)) {
      return error(res, "The email or verification code is invalid.", 400);
    }

    const user = await User.findOne({ email }).select(
      "+customerOtpHash +customerOtpExpiresAt +customerOtpAttempts +pendingCustomerName +customerSessionVersion"
    );
    if (!user || user.status !== "active" || !user.customerOtpHash || !user.customerOtpExpiresAt) {
      return error(res, "The email or verification code is invalid. Request a new code and try again.", 401);
    }
    if (user.customerOtpExpiresAt.getTime() <= Date.now()) {
      user.customerOtpHash = null;
      user.customerOtpExpiresAt = null;
      user.customerOtpAttempts = 0;
      await user.save();
      return error(res, "That code has expired. Request a new one.", 401);
    }
    if (user.customerOtpAttempts >= config.otp.maxAttempts) {
      user.customerOtpHash = null;
      user.customerOtpExpiresAt = null;
      user.customerOtpAttempts = 0;
      await user.save();
      return error(res, "Too many incorrect attempts. Request a new code.", 429);
    }
    if (!(await compareOtp(otp, user.customerOtpHash))) {
      user.customerOtpAttempts += 1;
      await user.save();
      return error(res, "The email or verification code is invalid.", 401);
    }

    user.customerOtpHash = null;
    user.customerOtpExpiresAt = null;
    user.customerOtpAttempts = 0;
    if (user.pendingCustomerName) {
      user.name = user.pendingCustomerName;
      user.pendingCustomerName = "";
      user.isGuest = false;
    }
    user.lastLoginAt = new Date();
    await user.save();

    const token = jwt.sign(
      { sub: user._id.toString(), email: user.email, role: user.role || "user", emailVerified: true, sessionVersion: Number(user.customerSessionVersion || 0) },
      config.jwtSecret,
      { expiresIn: `${CUSTOMER_SESSION_DAYS}d` }
    );
    return success(res, { token, user: publicCustomer(user) }, "Signed in successfully", 200);
  } catch (err) {
    logger.error("Customer OTP verification failed:", err);
    return error(res, "Could not verify the code. Please try again.", 500);
  }
};

const getMe = async (req, res) => {
  try {
    return success(res, publicCustomer(req.user), "Customer profile retrieved", 200);
  } catch (err) {
    logger.error("Error in getMe:", err);
    return error(res, "Failed to get user profile", 500);
  }
};

const findOwnedBookings = (user) => FlightBookings.find({
  $or: [
    { userId: user._id },
    { email: user.email },
    { contactEmail: user.email },
  ],
}).sort({ createdAt: -1 });

const bookingSummary = (booking) => {
  const firstLeg = booking.flight?.legs?.[0] || {};
  const departure = booking.flight?.departure || firstLeg.departure || {};
  const arrival = booking.flight?.arrival || firstLeg.arrival || {};
  return {
    id: booking._id.toString(),
    orderId: booking.bookingReference || booking.bookingId || booking._id.toString(),
    bookingReference: booking.bookingReference,
    bookingDate: booking.createdAt,
    route: {
      origin: departure.code || booking.searchData?.origin || "—",
      destination: arrival.code || booking.searchData?.destination || "—",
    },
    travelDate: departure.dateTime || departure.time || booking.searchData?.departureDate || null,
    amount: booking.chargedAmountMinor == null
      ? booking.totalPrice
      : booking.chargedAmountMinor / (10 ** Number(booking.paymentCurrencyDecimals ?? 2)),
    currency: booking.paymentCurrency || booking.currency,
    paymentStatus: booking.status === "paid" ? "paid" : booking.status,
    canDownload: booking.status === "paid" || booking.status === "confirmed",
  };
};

const getMyBookings = async (req, res) => {
  try {
    const bookings = await findOwnedBookings(req.user);
    return success(res, bookings.map(bookingSummary), "Customer bookings retrieved", 200);
  } catch (err) {
    logger.error("Error in getMyBookings:", err);
    return error(res, "Failed to get customer bookings", 500);
  }
};

const downloadMyBookingDocument = async (req, res) => {
  try {
    const { identifier } = req.params;
    const trimmed = String(identifier || "").trim();
    if (!trimmed) return error(res, "Order reference is required.", 400);
    const upper = trimmed.toUpperCase();
    const conditions = [
      { pnr: upper },
      { bookingReference: upper },
      { bookingId: upper },
      { bookingId: trimmed },
    ];
    if (/^[a-f\d]{24}$/i.test(trimmed)) conditions.push({ _id: trimmed });

    const booking = await FlightBookings.findOne({
      $and: [
        { $or: conditions },
        { $or: [{ userId: req.user._id }, { email: req.user.email }, { contactEmail: req.user.email }] },
      ],
    });
    if (!booking) return error(res, "Order not found for this account.", 404);
    if (booking.status !== "paid" && booking.status !== "confirmed") {
      return error(res, "The document is available after payment is confirmed.", 409);
    }

    const pdfBuffer = await generateTicketPdfBuffer(booking);
    const filename = `${booking.bookingReference || booking.bookingId || "FLIGHT"}_ITINERARY.pdf`;
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    res.setHeader("Cache-Control", "private, no-store");
    res.setHeader("Content-Length", pdfBuffer.length);
    return res.send(pdfBuffer);
  } catch (err) {
    logger.error("Customer document download failed:", err);
    return error(res, "Could not download the document. Please try again.", 500);
  }
};

const logoutCustomer = async (req, res) => {
  try {
    req.user.customerSessionVersion = Number(req.user.customerSessionVersion || 0) + 1;
    await req.user.save();
    return success(res, null, "Signed out successfully", 200);
  } catch (err) {
    logger.error("Customer logout failed:", err);
    return error(res, "Could not end this session. Please try again.", 500);
  }
};

module.exports = {
  requestLoginOtp,
  requestRegistrationOtp,
  verifyCustomerOtp,
  logoutCustomer,
  getMe,
  getMyBookings,
  downloadMyBookingDocument,
};
