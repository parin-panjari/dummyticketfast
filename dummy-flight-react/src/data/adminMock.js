// Sample data for the admin dashboard, used until /api/admin/* is wired.
// Shapes mirror what the real endpoints will return.

export const kpis = [
  { key: "revenue", label: "Revenue (30d)", value: "$12,480", delta: 12.4, trend: "up", hint: "service fees" },
  { key: "bookings", label: "Bookings (30d)", value: "1,284", delta: 8.1, trend: "up" },
  { key: "pending", label: "Pending payment", value: "37", delta: -4.2, trend: "down" },
  { key: "users", label: "Registered users", value: "3,942", delta: 5.6, trend: "up" },
];

// Revenue + bookings over the last 14 days.
export const revenueSeries = [
  { day: "Oct 16", revenue: 320, bookings: 34 },
  { day: "Oct 17", revenue: 410, bookings: 41 },
  { day: "Oct 18", revenue: 380, bookings: 38 },
  { day: "Oct 19", revenue: 520, bookings: 52 },
  { day: "Oct 20", revenue: 610, bookings: 58 },
  { day: "Oct 21", revenue: 470, bookings: 44 },
  { day: "Oct 22", revenue: 540, bookings: 51 },
  { day: "Oct 23", revenue: 690, bookings: 63 },
  { day: "Oct 24", revenue: 720, bookings: 67 },
  { day: "Oct 25", revenue: 650, bookings: 60 },
  { day: "Oct 26", revenue: 810, bookings: 74 },
  { day: "Oct 27", revenue: 760, bookings: 69 },
  { day: "Oct 28", revenue: 890, bookings: 81 },
  { day: "Oct 29", revenue: 940, bookings: 86 },
];

export const statusBreakdown = [
  { name: "Paid", value: 812, color: "#16a34a" },
  { name: "Pending", value: 164, color: "#f59e0b" },
  { name: "Cancelled", value: 98, color: "#ef4444" },
  { name: "Expired", value: 210, color: "#94a3b8" },
];

export const topCountries = [
  { country: "India", bookings: 356 },
  { country: "UAE", bookings: 289 },
  { country: "UK", bookings: 201 },
  { country: "USA", bookings: 178 },
  { country: "Singapore", bookings: 132 },
  { country: "Australia", bookings: 97 },
];

export const recentBookings = [
  { ref: "DF-8K3P2Q", customer: "Aarav Shah", route: "DEL → DXB", amount: "$12.00", status: "paid", date: "29 Oct, 14:22" },
  { ref: "DF-5M9R1T", customer: "Lena Fischer", route: "LHR → CDG", amount: "$8.00", status: "pending", date: "29 Oct, 13:58" },
  { ref: "DF-2J7W4X", customer: "Guest", route: "BOM → SIN", amount: "$12.00", status: "paid", date: "29 Oct, 13:40" },
  { ref: "DF-9F0C6Y", customer: "Diego Martín", route: "JFK → LHR", amount: "$18.00", status: "cancelled", date: "29 Oct, 12:11" },
  { ref: "DF-6H2L8Z", customer: "Mei Tan", route: "SIN → BKK", amount: "$6.00", status: "paid", date: "29 Oct, 11:47" },
];
