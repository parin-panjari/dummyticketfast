const jwt = require("jsonwebtoken");
const config = require("../config");
const logger = require("../config/logger");
const { error } = require("../helper/ApiResponse");
const Admin = require("../models/admin/admin");

// Verifies the Bearer JWT and loads the active admin onto req.admin.
const adminAuth = async (req, res, next) => {
  try {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : null;
    if (!token) return error(res, "Authentication required", 401);

    const payload = jwt.verify(token, config.jwtSecret);
    const admin = await Admin.findById(payload.sub);
    if (!admin || admin.status !== "active") {
      return error(res, "Account is not active", 401);
    }
    req.admin = admin;
    return next();
  } catch (err) {
    logger.debug("adminAuth failed:", err.message);
    return error(res, "Invalid or expired session", 401);
  }
};

// Restrict a route to specific roles, e.g. requireRole("superadmin").
const requireRole = (...roles) => (req, res, next) => {
  if (!req.admin || !roles.includes(req.admin.role)) {
    return error(res, "You don't have permission to do that", 403);
  }
  return next();
};

module.exports = { adminAuth, requireRole };
