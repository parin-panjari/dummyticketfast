const jwt = require("jsonwebtoken");
const config = require("../config");
const User = require("../models/user/user");
const { error } = require("../helper/ApiResponse");

/**
 * Require valid Customer JWT token.
 * Header: Authorization: Bearer <token>
 */
const requireCustomerAuth = async (req, res, next) => {
    try {
        const header = req.headers.authorization || "";
        const [scheme, token] = header.split(" ");

        if (!/^Bearer$/i.test(scheme) || !token) {
            return error(res, "Authentication required. Please sign in.", 401);
        }

        let payload;
        try {
            payload = jwt.verify(token, config.jwtSecret);
        } catch (err) {
            return error(res, "Session expired or invalid token. Please log in again.", 401);
        }

        // Reject legacy email-only customer tokens. Customer sessions must be
        // issued only after verifying control of the email address.
        if (payload.emailVerified !== true) {
            return error(res, "Please verify your email and sign in again.", 401);
        }

        const user = await User.findById(payload.sub).select("+customerSessionVersion");
        if (!user || user.status !== "active") {
            return error(res, "User account not found or inactive.", 401);
        }
        if (!Number.isInteger(payload.sessionVersion) || payload.sessionVersion !== Number(user.customerSessionVersion || 0)) {
            return error(res, "Session expired. Please sign in again.", 401);
        }

        req.user = user;
        next();
    } catch (err) {
        return error(res, "Authentication failure", 500, err.message);
    }
};

module.exports = {
    requireCustomerAuth,
};
