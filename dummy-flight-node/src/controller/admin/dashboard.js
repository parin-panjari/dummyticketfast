const FlightBookings = require("../../models/flights/flightReview");
const { success, error } = require("../../helper/ApiResponse");
const logger = require("../../config/logger");

/**
 * Helper to calculate percentage delta and trend.
 */
function calculateDelta(current, previous) {
  if (previous === 0) {
    if (current > 0) return { delta: 100, trend: "up" };
    return { delta: 0, trend: "up" };
  }
  const diff = current - previous;
  const pct = Number(((diff / previous) * 100).toFixed(1));
  return {
    delta: Math.abs(pct),
    trend: pct >= 0 ? "up" : "down",
  };
}

/**
 * Format currency amount.
 */
function formatCurrency(num) {
  return "$" + Number(num || 0).toLocaleString("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
}

/**
 * Get aggregated admin dashboard analytics.
 * GET /api/admin/dashboard
 */
const getDashboardData = async (req, res) => {
  try {
    const now = new Date();

    // Time windows
    const current30dStart = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const prior30dStart = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000);

    // 14-day timeline start (beginning of 13 days ago so total days = 14)
    const timelineStart = new Date(now);
    timelineStart.setDate(timelineStart.getDate() - 13);
    timelineStart.setHours(0, 0, 0, 0);

    // Run aggregations concurrently
    const [
      allTimeStatsAgg,
      current30dStatsAgg,
      prior30dStatsAgg,
      dailyTrendAgg,
      statusBreakdownAgg,
      topAirlinesAgg,
      recentBookingsDocs,
      totalUsersCount,
      prior30dUsersCount,
    ] = await Promise.all([
      // 1. All-time aggregate
      FlightBookings.aggregate([
        {
          $group: {
            _id: null,
            totalBookings: { $sum: 1 },
            paidCount: { $sum: { $cond: [{ $eq: ["$status", "paid"] }, 1, 0] } },
            pendingCount: { $sum: { $cond: [{ $eq: ["$status", "pending"] }, 1, 0] } },
            cancelledCount: { $sum: { $cond: [{ $eq: ["$status", "cancelled"] }, 1, 0] } },
            totalRevenue: {
              $sum: { $cond: [{ $eq: ["$status", "paid"] }, "$totalPrice", 0] },
            },
          },
        },
      ]),

      // 2. Current 30 days stats
      FlightBookings.aggregate([
        { $match: { createdAt: { $gte: current30dStart } } },
        {
          $group: {
            _id: null,
            bookings: { $sum: 1 },
            revenue: {
              $sum: { $cond: [{ $eq: ["$status", "paid"] }, "$totalPrice", 0] },
            },
            pending: { $sum: { $cond: [{ $eq: ["$status", "pending"] }, 1, 0] } },
          },
        },
      ]),

      // 3. Prior 30 days stats (for deltas)
      FlightBookings.aggregate([
        {
          $match: {
            createdAt: { $gte: prior30dStart, $lt: current30dStart },
          },
        },
        {
          $group: {
            _id: null,
            bookings: { $sum: 1 },
            revenue: {
              $sum: { $cond: [{ $eq: ["$status", "paid"] }, "$totalPrice", 0] },
            },
            pending: { $sum: { $cond: [{ $eq: ["$status", "pending"] }, 1, 0] } },
          },
        },
      ]),

      // 4. Daily trend (past 14 days)
      FlightBookings.aggregate([
        { $match: { createdAt: { $gte: timelineStart } } },
        {
          $group: {
            _id: {
              $dateToString: { format: "%Y-%m-%d", date: "$createdAt" },
            },
            revenue: {
              $sum: { $cond: [{ $eq: ["$status", "paid"] }, "$totalPrice", 0] },
            },
            bookings: { $sum: 1 },
          },
        },
      ]),

      // 5. Status breakdown (all time)
      FlightBookings.aggregate([
        {
          $group: {
            _id: "$status",
            count: { $sum: 1 },
          },
        },
      ]),

      // 6. Top airlines (strictly confirmed/paid bookings)
      FlightBookings.aggregate([
        { $match: { status: "paid", "flight.airline": { $exists: true, $ne: "" } } },
        {
          $group: {
            _id: "$flight.airline",
            bookings: { $sum: 1 },
            airlineCode: { $first: "$flight.airlineCode" },
            airlineLogo: { $first: "$flight.airlineLogo" },
          },
        },
        { $sort: { bookings: -1 } },
        { $limit: 6 },
      ]),

      // 7. Recent bookings (strictly confirmed/paid bookings, no pending/abandoned)
      FlightBookings.find({ status: "paid" })
        .sort({ createdAt: -1 })
        .limit(8)
        .lean(),

      // 8. Total unique users (emails)
      FlightBookings.distinct("email", {
        email: { $exists: true, $ne: "" },
      }),

      // 9. Unique users prior to 30 days ago
      FlightBookings.distinct("email", {
        email: { $exists: true, $ne: "" },
        createdAt: { $lt: current30dStart },
      }),
    ]);

    // Format current vs prior stats
    const cur30 = current30dStatsAgg[0] || { revenue: 0, bookings: 0, pending: 0 };
    const prev30 = prior30dStatsAgg[0] || { revenue: 0, bookings: 0, pending: 0 };
    const allStats = allTimeStatsAgg[0] || { totalBookings: 0, pendingCount: 0, totalRevenue: 0 };

    const revDelta = calculateDelta(cur30.revenue, prev30.revenue);
    const bookDelta = calculateDelta(cur30.bookings, prev30.bookings);
    const pendDelta = calculateDelta(cur30.pending, prev30.pending);

    const totalUsers = totalUsersCount.length || 0;
    const priorUsers = prior30dUsersCount.length || 0;
    const userDelta = calculateDelta(totalUsers, priorUsers);

    const kpis = [
      {
        key: "revenue",
        label: "Revenue (30d)",
        value: formatCurrency(cur30.revenue),
        rawRevenue: cur30.revenue,
        delta: revDelta.delta,
        trend: revDelta.trend,
        hint: "service fees",
      },
      {
        key: "bookings",
        label: "Bookings (30d)",
        value: cur30.bookings.toLocaleString(),
        rawBookings: cur30.bookings,
        delta: bookDelta.delta,
        trend: bookDelta.trend,
        hint: "vs last 30 days",
      },
      {
        key: "pending",
        label: "Abandoned checkouts",
        value: allStats.pendingCount.toLocaleString(),
        rawPending: allStats.pendingCount,
        delta: pendDelta.delta,
        trend: pendDelta.trend,
        hint: "unpaid / abandoned",
      },
      {
        key: "users",
        label: "Registered users",
        value: totalUsers.toLocaleString(),
        rawUsers: totalUsers,
        delta: userDelta.delta,
        trend: userDelta.trend,
        hint: "vs last 30 days",
      },
    ];

    // Build 14-day continuous timeline
    const dailyMap = new Map();
    dailyTrendAgg.forEach((item) => {
      dailyMap.set(item._id, {
        revenue: Math.round(item.revenue * 100) / 100,
        bookings: item.bookings,
      });
    });

    const revenueSeries = [];
    for (let i = 0; i < 14; i++) {
      const d = new Date(timelineStart);
      d.setDate(d.getDate() + i);
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, "0");
      const dd = String(d.getDate()).padStart(2, "0");
      const dateKey = `${yyyy}-${mm}-${dd}`;
      const dayLabel = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });

      const dayData = dailyMap.get(dateKey) || { revenue: 0, bookings: 0 };
      revenueSeries.push({
        day: dayLabel,
        revenue: dayData.revenue,
        bookings: dayData.bookings,
      });
    }

    // Build Status Breakdown
    const statusColorMap = {
      paid: "#16a34a",
      pending: "#f59e0b",
      cancelled: "#ef4444",
      expired: "#94a3b8",
    };

    const statusCounts = {
      paid: 0,
      pending: 0,
      cancelled: 0,
      expired: 0,
    };

    statusBreakdownAgg.forEach((s) => {
      const st = (s._id || "").toLowerCase();
      if (statusCounts[st] !== undefined) {
        statusCounts[st] = s.count;
      } else {
        // dynamic unrecognized status
        statusCounts[st] = s.count;
      }
    });

    const statusBreakdown = [
      { name: "Paid", value: statusCounts.paid || 0, color: statusColorMap.paid },
      { name: "Abandoned", value: statusCounts.pending || 0, color: statusColorMap.pending },
      { name: "Cancelled", value: statusCounts.cancelled || 0, color: statusColorMap.cancelled },
    ];
    if (statusCounts.expired > 0) {
      statusBreakdown.push({
        name: "Expired",
        value: statusCounts.expired,
        color: statusColorMap.expired,
      });
    }

    // Top airlines (with codes and logos)
    const topAirlines = topAirlinesAgg.map((a) => ({
      name: a._id,
      country: a._id,
      bookings: a.bookings,
      code: a.airlineCode || (a._id ? a._id.slice(0, 2).toUpperCase() : ""),
      logo: a.airlineLogo || "",
    }));

    // If no airlines yet, provide fallback empty array
    const topCountries = topAirlines;

    // Recent bookings mapping
    const recentBookings = recentBookingsDocs.map((b) => {
      const route =
        b.flight?.departure?.code && b.flight?.arrival?.code
          ? `${b.flight.departure.code} → ${b.flight.arrival.code}`
          : b.flight?.airline || "Flight";

      const customer =
        b.email ||
        b.contactEmail ||
        (b.passengers?.[0]?.firstName
          ? `${b.passengers[0].firstName} ${b.passengers[0].lastName || ""}`.trim()
          : "Guest");

      const currSymbol = b.currency === "USD" || !b.currency ? "$" : `${b.currency} `;
      const amount = `${currSymbol}${Number(b.totalPrice || 0).toFixed(2)}`;

      const dateStr = b.createdAt
        ? new Date(b.createdAt).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          })
        : "—";

      return {
        id: b._id.toString(),
        ref: b.pnr || b.bookingReference || "—",
        pnr: b.pnr || "—",
        customer,
        route,
        amount,
        rawAmount: b.totalPrice,
        currency: b.currency || "USD",
        status: b.status || "pending",
        date: dateStr,
      };
    });

    const payload = {
      kpis,
      revenueSeries,
      statusBreakdown,
      topCountries,
      topAirlines,
      recentBookings,
      totalStatus: allStats.totalBookings || 0,
      summary: {
        totalRevenue: allStats.totalRevenue || 0,
        totalBookings: allStats.totalBookings || 0,
        paidBookings: allStats.paidCount || 0,
        pendingBookings: allStats.pendingCount || 0,
        cancelledBookings: allStats.cancelledCount || 0,
        uniqueUsers: totalUsers,
      },
    };

    return success(res, payload, "Dashboard data retrieved successfully", 200);
  } catch (err) {
    logger.error("Error in getDashboardData:", err);
    return error(res, "Failed to retrieve dashboard data", 500, err.message);
  }
};

module.exports = {
  getDashboardData,
};
