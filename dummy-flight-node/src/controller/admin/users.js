const FlightBookings = require("../../models/flights/flightReview");
const { success, error } = require("../../helper/ApiResponse");
const logger = require("../../config/logger");

/**
 * Escape regex special characters
 */
function escapeRegex(text) {
    return text.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, "\\$&");
}

/**
 * List unique customer emails and their aggregated booking stats.
 * GET /api/admin/users
 */
const listUsers = async (req, res) => {
    try {
        const page = Math.max(1, parseInt(req.query.page, 10) || 1);
        const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 15));
        const skip = (page - 1) * limit;

        const { search, sort = "newest" } = req.query;

        // Base project stage to extract normalized lowercase email
        const projectStage = {
            $project: {
                normalizedEmail: {
                    $toLower: {
                        $trim: {
                            input: { $ifNull: ["$email", "$contactEmail"] },
                        },
                    },
                },
                pnr: 1,
                bookingReference: 1,
                totalPrice: 1,
                currency: 1,
                status: 1,
                createdAt: 1,
            },
        };

        // Filter out empty emails
        const matchStage = {
            $match: {
                normalizedEmail: { $exists: true, $ne: "" },
            },
        };

        // Group by unique email
        const groupStage = {
            $group: {
                _id: "$normalizedEmail",
                bookingsCount: { $sum: 1 },
                paidCount: {
                    $sum: { $cond: [{ $eq: ["$status", "paid"] }, 1, 0] },
                },
                totalSpent: {
                    $sum: {
                        $cond: [{ $eq: ["$status", "paid"] }, "$totalPrice", 0],
                    },
                },
                lastBookingAt: { $max: "$createdAt" },
                firstBookingAt: { $min: "$createdAt" },
                pnrs: { $push: "$pnr" },
                latestStatus: { $last: "$status" },
            },
        };

        // Build search filter on the grouped results if search query is provided
        const postFilter = {};
        if (search && search.trim()) {
            const q = search.trim();
            const regex = new RegExp(escapeRegex(q), "i");
            postFilter.$or = [
                { _id: regex },
                { pnrs: regex },
            ];
        }

        // Determine sort
        let sortStage = { lastBookingAt: -1 };
        if (sort === "oldest") sortStage = { firstBookingAt: 1 };
        else if (sort === "bookings_desc") sortStage = { bookingsCount: -1 };
        else if (sort === "bookings_asc") sortStage = { bookingsCount: 1 };
        else if (sort === "spent_desc") sortStage = { totalSpent: -1 };

        // Pipeline to fetch paginated unique users
        const pipeline = [
            projectStage,
            matchStage,
            groupStage,
            ...(Object.keys(postFilter).length ? [{ $match: postFilter }] : []),
            { $sort: sortStage },
            {
                $facet: {
                    metadata: [{ $count: "total" }],
                    data: [{ $skip: skip }, { $limit: limit }],
                },
            },
        ];

        // Pipeline for overall KPI stats
        const statsPipeline = [
            projectStage,
            matchStage,
            groupStage,
            {
                $group: {
                    _id: null,
                    totalUniqueEmails: { $sum: 1 },
                    totalReservations: { $sum: "$bookingsCount" },
                    totalSpentAcrossUsers: { $sum: "$totalSpent" },
                    repeatCustomers: {
                        $sum: { $cond: [{ $gt: ["$bookingsCount", 1] }, 1, 0] },
                    },
                },
            },
        ];

        const [results, statsRes] = await Promise.all([
            FlightBookings.aggregate(pipeline),
            FlightBookings.aggregate(statsPipeline),
        ]);

        const facet = results[0] || { metadata: [], data: [] };
        const totalCount = facet.metadata[0]?.total || 0;
        const totalPages = Math.ceil(totalCount / limit) || 1;

        const kpi = statsRes[0] || {
            totalUniqueEmails: 0,
            totalReservations: 0,
            totalSpentAcrossUsers: 0,
            repeatCustomers: 0,
        };

        const responseData = {
            users: facet.data.map((u) => ({
                id: u._id,
                email: u._id,
                bookingsCount: u.bookingsCount,
                paidCount: u.paidCount,
                totalSpent: Number((u.totalSpent || 0).toFixed(2)),
                latestPnr: u.pnrs && u.pnrs.length ? u.pnrs[u.pnrs.length - 1] : "—",
                pnrs: u.pnrs || [],
                lastBookingAt: u.lastBookingAt,
                firstBookingAt: u.firstBookingAt,
                status: u.latestStatus || "active",
            })),
            pagination: {
                total: totalCount,
                page,
                limit,
                pages: totalPages,
            },
            stats: {
                totalUniqueEmails: kpi.totalUniqueEmails,
                totalReservations: kpi.totalReservations,
                totalSpentAcrossUsers: Number((kpi.totalSpentAcrossUsers || 0).toFixed(2)),
                repeatCustomers: kpi.repeatCustomers,
            },
        };

        return success(res, responseData, "Unique customer emails retrieved successfully", 200);
    } catch (err) {
        logger.error("Error in listUsers:", err);
        return error(res, "Failed to retrieve users", 500, err.message);
    }
};

/**
 * Get all flight bookings and stats for a specific customer email.
 * GET /api/admin/users/:id
 */
const getUserById = async (req, res) => {
    try {
        const rawId = req.params.id;
        if (!rawId) return error(res, "Customer email is required", 400);

        const decodedEmail = decodeURIComponent(rawId).trim().toLowerCase();
        const emailRegex = new RegExp(`^${escapeRegex(decodedEmail)}$`, "i");

        // Fetch all bookings created with this email
        const bookings = await FlightBookings.find({
            $or: [{ email: emailRegex }, { contactEmail: emailRegex }],
        })
            .sort({ createdAt: -1 })
            .lean();

        if (!bookings.length) {
            return error(res, `No bookings found for email "${decodedEmail}"`, 404);
        }

        const totalSpent = bookings.reduce(
            (sum, b) => (b.status === "paid" ? sum + (b.totalPrice || 0) : sum),
            0
        );

        const firstBooking = bookings[bookings.length - 1];
        const lastBooking = bookings[0];

        const userProfile = {
            id: decodedEmail,
            email: decodedEmail,
            bookingsCount: bookings.length,
            paidCount: bookings.filter((b) => b.status === "paid").length,
            totalSpent: Number(totalSpent.toFixed(2)),
            firstBookingAt: firstBooking.createdAt,
            lastBookingAt: lastBooking.createdAt,
            status: lastBooking.status === "paid" ? "active" : "pending",
        };

        return success(
            res,
            {
                user: userProfile,
                bookings: bookings.map((b) => ({
                    id: b._id.toString(),
                    pnr: b.pnr,
                    bookingReference: b.bookingReference,
                    status: b.status,
                    flight: b.flight,
                    passengers: b.passengers || [],
                    passengerCount: b.passengers?.length || 1,
                    totalPrice: b.totalPrice,
                    currency: b.currency || "USD",
                    transactionId: b.transactionId,
                    paidAt: b.paidAt,
                    createdAt: b.createdAt,
                })),
            },
            "Customer bookings retrieved",
            200
        );
    } catch (err) {
        logger.error("Error in getUserById:", err);
        return error(res, "Failed to retrieve customer bookings", 500, err.message);
    }
};

/**
 * Status toggle handler (for compatibility).
 * PATCH /api/admin/users/:id/status
 */
const updateUserStatus = async (req, res) => {
    try {
        const rawId = req.params.id;
        const { status } = req.body;
        return success(
            res,
            { id: rawId, status: status || "active" },
            `Customer status set to ${status || "active"}`,
            200
        );
    } catch (err) {
        logger.error("Error in updateUserStatus:", err);
        return error(res, "Failed to update status", 500, err.message);
    }
};

/**
 * Delete all bookings for this customer email.
 * DELETE /api/admin/users/:id
 */
const deleteUser = async (req, res) => {
    try {
        const rawId = req.params.id;
        const decodedEmail = decodeURIComponent(rawId).trim().toLowerCase();
        const emailRegex = new RegExp(`^${escapeRegex(decodedEmail)}$`, "i");

        const result = await FlightBookings.deleteMany({
            $or: [{ email: emailRegex }, { contactEmail: emailRegex }],
        });

        return success(
            res,
            { email: decodedEmail, deletedCount: result.deletedCount },
            `Removed ${result.deletedCount} booking(s) associated with ${decodedEmail}`,
            200
        );
    } catch (err) {
        logger.error("Error in deleteUser:", err);
        return error(res, "Failed to delete customer records", 500, err.message);
    }
};

module.exports = {
    listUsers,
    getUserById,
    updateUserStatus,
    deleteUser,
};
