const mongoose = require("mongoose");
const FlightBookings = require("../../models/flights/flightReview");
const { success, error } = require("../../helper/ApiResponse");
const logger = require("../../config/logger");

/**
 * List flight bookings with search, filters, pagination, and KPI summary.
 * GET /api/admin/bookings
 */
const listBookings = async (req, res) => {
    try {
        const page = Math.max(1, parseInt(req.query.page, 10) || 1);
        const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 15));
        const skip = (page - 1) * limit;

        const { status, search, sort = "newest" } = req.query;

        // Build filter
        const filter = {};

        if (status && status !== "all") {
            filter.status = status.toLowerCase();
        }

        if (search && search.trim()) {
            const q = search.trim();
            const regex = new RegExp(q, "i");
            const orList = [
                { pnr: regex },
                { bookingReference: regex },
                { bookingId: regex },
                { email: regex },
                { contactEmail: regex },
                { transactionId: regex },
                { "flight.airline": regex },
                { "flight.airlineCode": regex },
                { "passengers.firstName": regex },
                { "passengers.lastName": regex },
            ];

            if (mongoose.Types.ObjectId.isValid(q) && q.length === 24) {
                orList.push({ _id: new mongoose.Types.ObjectId(q) });
            }

            filter.$or = orList;
        }

        // Determine sort order
        let sortOption = { createdAt: -1 };
        if (sort === "oldest") sortOption = { createdAt: 1 };
        else if (sort === "amount_desc") sortOption = { totalPrice: -1 };
        else if (sort === "amount_asc") sortOption = { totalPrice: 1 };

        // Fetch bookings and total count
        const [bookings, totalCount] = await Promise.all([
            FlightBookings.find(filter)
                .sort(sortOption)
                .skip(skip)
                .limit(limit)
                .populate("userId", "name email isGuest")
                .lean(),
            FlightBookings.countDocuments(filter),
        ]);

        // Calculate KPI summary stats across all records
        const [statsAgg] = await FlightBookings.aggregate([
            {
                $group: {
                    _id: null,
                    totalBookings: { $sum: 1 },
                    paidCount: {
                        $sum: { $cond: [{ $eq: ["$status", "paid"] }, 1, 0] },
                    },
                    pendingCount: {
                        $sum: { $cond: [{ $eq: ["$status", "pending"] }, 1, 0] },
                    },
                    cancelledCount: {
                        $sum: { $cond: [{ $eq: ["$status", "cancelled"] }, 1, 0] },
                    },
                    totalRevenue: {
                        $sum: {
                            $cond: [{ $eq: ["$status", "paid"] }, "$totalPrice", 0],
                        },
                    },
                },
            },
        ]);

        const stats = statsAgg || {
            totalBookings: 0,
            paidCount: 0,
            pendingCount: 0,
            cancelledCount: 0,
            totalRevenue: 0,
        };

        const totalPages = Math.ceil(totalCount / limit) || 1;

        const responseData = {
            bookings: bookings.map((b) => ({
                id: b._id.toString(),
                pnr: b.pnr,
                bookingReference: b.bookingReference,
                bookingId: b.bookingId || b.bookingReference,
                status: b.status,
                flight: b.flight,
                passengers: b.passengers,
                passengerCount: b.passengers?.length || (b.adult || 1) + (b.child || 0) + (b.infant || 0),
                totalPrice: b.totalPrice,
                currency: b.currency,
                email: b.email || b.contactEmail || "",
                isGuest: b.isGuest,
                user: b.userId,
                transactionId: b.transactionId,
                paymentMethod: b.paymentMethod,
                paidAt: b.paidAt,
                createdAt: b.createdAt,
            })),
            pagination: {
                total: totalCount,
                page,
                limit,
                pages: totalPages,
            },
            stats: {
                totalBookings: stats.totalBookings,
                paidCount: stats.paidCount,
                pendingCount: stats.pendingCount,
                cancelledCount: stats.cancelledCount,
                totalRevenue: Number((stats.totalRevenue || 0).toFixed(2)),
            },
        };

        return success(res, responseData, "Bookings retrieved successfully", 200);
    } catch (err) {
        logger.error("Error in listBookings:", err);
        return error(res, "Failed to retrieve bookings", 500, err.message);
    }
};

/**
 * Get single booking by ID or PNR.
 * GET /api/admin/bookings/:id
 */
const getBookingById = async (req, res) => {
    try {
        const { id } = req.params;
        if (!id) return error(res, "Booking ID is required", 400);

        const trimmed = String(id).trim();
        const upper = trimmed.toUpperCase();
        const isObjectId = mongoose.Types.ObjectId.isValid(trimmed) && trimmed.length === 24;

        const query = isObjectId
            ? { $or: [{ _id: trimmed }, { pnr: upper }, { bookingReference: upper }, { bookingId: upper }] }
            : { $or: [{ pnr: upper }, { bookingReference: upper }, { bookingId: upper }] };

        const booking = await FlightBookings.findOne(query).populate("userId", "name email isGuest").lean();
        if (!booking) {
            return error(res, "Booking not found", 404);
        }

        return success(
            res,
            {
                ...booking,
                id: booking._id.toString(),
            },
            "Booking retrieved",
            200
        );
    } catch (err) {
        logger.error("Error in getBookingById:", err);
        return error(res, "Failed to get booking", 500, err.message);
    }
};

/**
 * Update booking status (e.g. paid, pending, cancelled).
 * PATCH /api/admin/bookings/:id/status
 */
const updateBookingStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        const validStatuses = ["pending", "paid", "cancelled"];
        if (!status || !validStatuses.includes(status.toLowerCase())) {
            return error(res, `Status must be one of: ${validStatuses.join(", ")}`, 400);
        }

        const booking = await FlightBookings.findById(id);
        if (!booking) {
            return error(res, "Booking not found", 404);
        }

        const newStatus = status.toLowerCase();
        booking.status = newStatus;
        if (newStatus === "paid" && !booking.paidAt) {
            booking.paidAt = new Date();
        }

        await booking.save();

        return success(
            res,
            {
                id: booking._id.toString(),
                status: booking.status,
                paidAt: booking.paidAt,
                pnr: booking.pnr,
                bookingReference: booking.bookingReference,
            },
            `Booking status updated to ${newStatus}`,
            200
        );
    } catch (err) {
        logger.error("Error in updateBookingStatus:", err);
        return error(res, "Failed to update booking status", 500, err.message);
    }
};

/**
 * Delete a booking (admin cleanup).
 * DELETE /api/admin/bookings/:id
 */
const deleteBooking = async (req, res) => {
    try {
        const { id } = req.params;
        const booking = await FlightBookings.findByIdAndDelete(id);
        if (!booking) {
            return error(res, "Booking not found", 404);
        }
        return success(res, { id }, "Booking deleted successfully", 200);
    } catch (err) {
        logger.error("Error in deleteBooking:", err);
        return error(res, "Failed to delete booking", 500, err.message);
    }
};

module.exports = {
    listBookings,
    getBookingById,
    updateBookingStatus,
    deleteBooking,
};
