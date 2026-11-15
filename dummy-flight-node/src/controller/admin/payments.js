const mongoose = require("mongoose");
const FlightBookings = require("../../models/flights/flightReview");
const { success, error } = require("../../helper/ApiResponse");
const logger = require("../../config/logger");

/**
 * List payment transactions with search, pagination, and KPI metrics.
 * Strictly returns successful (paid) bookings with recorded payment transactions.
 * GET /api/admin/payments
 */
const listPayments = async (req, res) => {
    try {
        const page = Math.max(1, parseInt(req.query.page, 10) || 1);
        const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 15));
        const skip = (page - 1) * limit;

        const { search, sort = "newest" } = req.query;

        // Base filter: ONLY successful paid bookings with a recorded transaction ID
        const filter = {
            status: "paid",
            transactionId: { $exists: true, $ne: "" },
        };

        if (search && search.trim()) {
            const q = search.trim();
            const regex = new RegExp(q, "i");
            const searchOr = [
                { transactionId: regex },
                { paymentIntentId: regex },
                { razorpayPaymentId: regex },
                { razorpayOrderId: regex },
                { pnr: regex },
                { bookingReference: regex },
                { email: regex },
                { contactEmail: regex },
            ];

            if (mongoose.Types.ObjectId.isValid(q) && q.length === 24) {
                searchOr.push({ _id: new mongoose.Types.ObjectId(q) });
            }

            filter.$and = [{ $or: searchOr }];
        }

        // Determine sort order
        let sortOption = { paidAt: -1, createdAt: -1 };
        if (sort === "oldest") sortOption = { paidAt: 1, createdAt: 1 };
        else if (sort === "amount_desc") sortOption = { totalPrice: -1 };
        else if (sort === "amount_asc") sortOption = { totalPrice: 1 };

        // Fetch transactions and total count
        const [payments, totalCount] = await Promise.all([
            FlightBookings.find(filter)
                .sort(sortOption)
                .skip(skip)
                .limit(limit)
                .lean(),
            FlightBookings.countDocuments(filter),
        ]);

        // Aggregate financial stats across successful payments
        const statsAgg = await FlightBookings.aggregate([
            {
                $match: {
                    status: "paid",
                    transactionId: { $exists: true, $ne: "" },
                },
            },
            {
                $group: {
                    _id: { $ifNull: ["$paymentCurrency", { $ifNull: ["$currency", "USD"] }] },
                    successfulCount: { $sum: 1 },
                    totalRevenue: {
                        $sum: {
                            $cond: [
                                { $ne: ["$chargedAmountMinor", null] },
                                { $divide: ["$chargedAmountMinor", { $pow: [10, { $ifNull: ["$paymentCurrencyDecimals", 2] }] }] },
                                "$totalPrice",
                            ],
                        },
                    },
                },
            },
        ]);

        const revenueByCurrency = statsAgg.map((row) => ({
            currency: row._id,
            successfulCount: row.successfulCount,
            totalRevenue: Number((row.totalRevenue || 0).toFixed(2)),
            averageOrderValue: Number((row.totalRevenue / row.successfulCount).toFixed(2)),
        }));
        const successfulCount = revenueByCurrency.reduce((sum, row) => sum + row.successfulCount, 0);
        const totalPages = Math.ceil(totalCount / limit) || 1;

        const responseData = {
            payments: payments.map((p) => ({
                id: p._id.toString(),
                transactionId: p.transactionId || p.paymentIntentId,
                pnr: p.pnr,
                bookingReference: p.bookingReference,
                bookingId: p.bookingId || p.bookingReference,
                amount: p.chargedAmountMinor == null
                    ? p.totalPrice
                    : Number((p.chargedAmountMinor / (10 ** (p.paymentCurrencyDecimals ?? 2))).toFixed(p.paymentCurrencyDecimals ?? 2)),
                currency: p.paymentCurrency || p.currency || "USD",
                pricingAmount: p.totalPrice,
                pricingCurrency: p.currency || "USD",
                exchangeRate: p.exchangeRate,
                exchangeRateDate: p.exchangeRateDate,
                exchangeRateSource: p.exchangeRateSource,
                exchangeRateMarginPercent: p.exchangeRateMarginPercent,
                status: "paid",
                paymentMethod: p.paymentProvider || (p.paymentMethod === "online" ? "stripe" : p.paymentMethod) || "stripe",
                paymentProvider: p.paymentProvider || "stripe",
                providerOrderId: p.razorpayOrderId || "",
                customerEmail: p.email || p.contactEmail || "—",
                flightAirline: p.flight?.airline || "Flight",
                paidAt: p.paidAt || p.createdAt,
                createdAt: p.createdAt,
            })),
            pagination: {
                total: totalCount,
                page,
                limit,
                pages: totalPages,
            },
            stats: {
                totalTransactions: successfulCount,
                successfulCount,
                revenueByCurrency,
            },
        };

        return success(res, responseData, "Successful payments retrieved successfully", 200);
    } catch (err) {
        logger.error("Error in listPayments:", err);
        return error(res, "Failed to retrieve payments", 500, err.message);
    }
};

/**
 * Get single payment transaction details.
 * GET /api/admin/payments/:id
 */
const getPaymentById = async (req, res) => {
    try {
        const { id } = req.params;
        if (!id) return error(res, "Payment ID or Transaction ID is required", 400);

        const isObjectId = mongoose.Types.ObjectId.isValid(id) && id.length === 24;
        const query = isObjectId
            ? {
                  $or: [
                      { _id: id },
                      { transactionId: id },
                      { paymentIntentId: id },
                      { razorpayPaymentId: id },
                      { razorpayOrderId: id },
                      { pnr: id.toUpperCase() },
                  ],
              }
            : {
                  $or: [
                      { transactionId: id },
                      { paymentIntentId: id },
                  { razorpayPaymentId: id },
                  { razorpayOrderId: id },
                      { pnr: id.toUpperCase() },
                  ],
              };

        const booking = await FlightBookings.findOne(query).lean();

        if (!booking) {
            return error(res, "Payment transaction record not found", 404);
        }

        return success(
            res,
            {
                id: booking._id.toString(),
                transactionId: booking.transactionId || booking.paymentIntentId || "—",
                pnr: booking.pnr,
                bookingReference: booking.bookingReference,
                amount: booking.chargedAmountMinor == null
                    ? booking.totalPrice
                    : Number((booking.chargedAmountMinor / (10 ** (booking.paymentCurrencyDecimals ?? 2))).toFixed(booking.paymentCurrencyDecimals ?? 2)),
                currency: booking.paymentCurrency || booking.currency || "USD",
                pricingAmount: booking.totalPrice,
                pricingCurrency: booking.currency || "USD",
                exchangeRate: booking.exchangeRate,
                exchangeRateDate: booking.exchangeRateDate,
                exchangeRateSource: booking.exchangeRateSource,
                exchangeRateMarginPercent: booking.exchangeRateMarginPercent,
                status: booking.status || "paid",
                paymentMethod: booking.paymentProvider || (booking.paymentMethod === "online" ? "stripe" : booking.paymentMethod) || "stripe",
                paymentProvider: booking.paymentProvider || "stripe",
                providerOrderId: booking.razorpayOrderId || "",
                customerEmail: booking.email || booking.contactEmail || "—",
                flight: booking.flight,
                passengers: booking.passengers || [],
                paidAt: booking.paidAt || booking.createdAt,
                createdAt: booking.createdAt,
            },
            "Payment details retrieved",
            200
        );
    } catch (err) {
        logger.error("Error in getPaymentById:", err);
        return error(res, "Failed to retrieve payment details", 500, err.message);
    }
};

module.exports = {
    listPayments,
    getPaymentById,
};
