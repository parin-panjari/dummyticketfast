const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            default: "Guest Customer",
            trim: true,
        },
        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
            index: true,
        },
        phone: {
            type: String,
            default: "",
            trim: true,
        },
        isGuest: {
            type: Boolean,
            default: true,
        },
        role: {
            type: String,
            default: "user",
        },
        status: {
            type: String,
            enum: ["active", "inactive"],
            default: "active",
        },
        bookingsCount: {
            type: Number,
            default: 1,
        },
        lastBookingAt: {
            type: Date,
            default: Date.now,
        },
        customerOtpHash: { type: String, default: null, select: false },
        customerOtpExpiresAt: { type: Date, default: null, select: false },
        customerOtpAttempts: { type: Number, default: 0, select: false },
        customerOtpLastSentAt: { type: Date, default: null, select: false },
        pendingCustomerName: { type: String, default: "", select: false },
        lastLoginAt: { type: Date, default: null },
        customerSessionVersion: { type: Number, default: 0, select: false },
    },
    { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);
