const jwt = require("jsonwebtoken");
const Admin = require("../../models/admin/admin");
const config = require("../../config");
const logger = require("../../config/logger");
const { success, error } = require("../../helper/ApiResponse");
const { generateOtp, hashOtp, compareOtp } = require("../../helper/otp");
const { sendOtpEmail } = require("../../helper/email");

const maskEmail = (email) => {
  const [user, domain] = email.split("@");
  if (!domain) return email;
  const shown = user.slice(0, 2);
  return `${shown}${"*".repeat(Math.max(1, user.length - 2))}@${domain}`;
};

const signToken = (admin) =>
  jwt.sign(
    { sub: admin._id.toString(), role: admin.role, email: admin.email },
    config.jwtSecret,
    { expiresIn: "60m" }
  );

/**
 * Step 1 — verify email + password, then email a one-time code.
 * POST /api/admin/auth/login
 */
const login = async (req, res) => {
  try {
    const email = String(req.body.email || "").toLowerCase().trim();
    const password = String(req.body.password || "");
    if (!email || !password) {
      return error(res, "Email and password are required", 400);
    }

    // Include the normally-hidden passwordHash for verification.
    const admin = await Admin.findOne({ email }).select("+passwordHash");
    const ok = admin && admin.status === "active" && (await admin.verifyPassword(password));
    if (!ok) {
      // Generic message — don't reveal whether the email exists.
      return error(res, "Invalid email or password", 401);
    }

    const otp = generateOtp(config.otp.length);
    admin.otpHash = await hashOtp(otp);
    admin.otpExpiresAt = new Date(Date.now() + config.otp.expMinutes * 60000);
    admin.otpAttempts = 0;
    admin.otpLastSentAt = new Date();
    await admin.save();

    try {
      await sendOtpEmail(email, otp);
    } catch (e) {
      logger.error("Failed to send OTP email:", e.message);
      return error(res, "Could not send the verification code. Please try again.", 502);
    }

    // In development without SMTP configured, surface the code so the flow is
    // testable. This never happens once SMTP is set or in production.
    const devOtp =
      config.env !== "production" && !config.smtp.configured ? otp : undefined;
    if (devOtp) logger.warn(`[DEV] Admin OTP for ${email}: ${otp}`);

    return success(
      res,
      { otpRequired: true, email: maskEmail(email), ...(devOtp ? { devOtp } : {}) },
      "We've emailed you a verification code",
      200
    );
  } catch (err) {
    logger.error("admin login error:", err);
    return error(res, "Login failed", 500);
  }
};

/**
 * Step 2 — verify the OTP and issue a JWT.
 * POST /api/admin/auth/verify-otp
 */
const verifyOtp = async (req, res) => {
  try {
    const email = String(req.body.email || "").toLowerCase().trim();
    const otp = String(req.body.otp || "").trim();
    if (!email || !otp) return error(res, "Email and code are required", 400);

    const admin = await Admin.findOne({ email }).select("+otpHash");
    if (!admin || !admin.otpHash || !admin.otpExpiresAt) {
      return error(res, "No login in progress. Please sign in again.", 400);
    }
    if (admin.otpExpiresAt.getTime() < Date.now()) {
      admin.otpHash = null;
      admin.otpExpiresAt = null;
      await admin.save();
      return error(res, "Code expired. Please sign in again.", 400);
    }
    if (admin.otpAttempts >= config.otp.maxAttempts) {
      admin.otpHash = null;
      admin.otpExpiresAt = null;
      await admin.save();
      return error(res, "Too many attempts. Please sign in again.", 429);
    }

    const match = await compareOtp(otp, admin.otpHash);
    if (!match) {
      admin.otpAttempts += 1;
      await admin.save();
      const left = Math.max(0, config.otp.maxAttempts - admin.otpAttempts);
      return error(res, `Incorrect code. ${left} attempt(s) left.`, 401);
    }

    admin.otpHash = null;
    admin.otpExpiresAt = null;
    admin.otpAttempts = 0;
    admin.lastLoginAt = new Date();
    await admin.save();

    return success(
      res,
      { token: signToken(admin), admin: admin.toProfile() },
      "Signed in successfully",
      200
    );
  } catch (err) {
    logger.error("admin verifyOtp error:", err);
    return error(res, "Verification failed", 500);
  }
};

/**
 * Resend the OTP (rate-limited by a short cooldown).
 * POST /api/admin/auth/resend-otp
 */
const resendOtp = async (req, res) => {
  try {
    const email = String(req.body.email || "").toLowerCase().trim();
    if (!email) return error(res, "Email is required", 400);

    const admin = await Admin.findOne({ email });
    // Respond the same whether or not there's a pending login, to avoid enumeration.
    if (!admin || admin.status !== "active") {
      return success(res, { otpRequired: true, email: maskEmail(email) }, "If that account exists, a new code was sent", 200);
    }
    if (
      admin.otpLastSentAt &&
      Date.now() - admin.otpLastSentAt.getTime() < config.otp.resendCooldownSec * 1000
    ) {
      return error(res, "Please wait a moment before requesting another code", 429);
    }

    const otp = generateOtp(config.otp.length);
    admin.otpHash = await hashOtp(otp);
    admin.otpExpiresAt = new Date(Date.now() + config.otp.expMinutes * 60000);
    admin.otpAttempts = 0;
    admin.otpLastSentAt = new Date();
    await admin.save();

    try {
      await sendOtpEmail(email, otp);
    } catch (e) {
      logger.error("Failed to resend OTP email:", e.message);
      return error(res, "Could not send the verification code. Please try again.", 502);
    }

    const devOtp =
      config.env !== "production" && !config.smtp.configured ? otp : undefined;
    if (devOtp) logger.warn(`[DEV] Admin OTP (resend) for ${email}: ${otp}`);

    return success(
      res,
      { otpRequired: true, email: maskEmail(email), ...(devOtp ? { devOtp } : {}) },
      "A new verification code was sent",
      200
    );
  } catch (err) {
    logger.error("admin resendOtp error:", err);
    return error(res, "Could not resend the code", 500);
  }
};

/**
 * Current admin (token check).
 * GET /api/admin/me
 */
const me = async (req, res) => success(res, { admin: req.admin.toProfile() }, "OK", 200);

module.exports = { login, verifyOtp, resendOtp, me };
