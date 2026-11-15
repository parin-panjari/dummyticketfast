// Admin navigation model, grouped for the sidebar.
// `icon` keys map to the Icon component in Sidebar.jsx.

export const navGroups = [
  {
    title: "Overview",
    items: [{ to: "/admin", label: "Dashboard", icon: "dashboard", end: true }],
  },
  {
    title: "Manage",
    items: [
      { to: "/admin/bookings", label: "Bookings", icon: "ticket" },
      { to: "/admin/users", label: "Users", icon: "users" },
      { to: "/admin/payments", label: "Payments", icon: "card" },
    ],
  },
  {
    title: "Settings",
    items: [
      { to: "/admin/currency", label: "Currency & Pricing", icon: "coins" },
      { to: "/admin/vendors", label: "Flight vendors", icon: "server" },
      { to: "/admin/audit", label: "Audit log", icon: "shield", badge: "soon" },
    ],
  },
];
