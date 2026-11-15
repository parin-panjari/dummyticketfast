import { useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";

const TITLES = {
  "/admin": "Dashboard",
  "/admin/bookings": "Bookings",
  "/admin/users": "Users",
  "/admin/payments": "Payments",
  "/admin/currency": "Currency & Pricing",
  "/admin/vendors": "Flight vendors",
  "/admin/audit": "Audit log",
};

export default function AdminLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const { pathname } = useLocation();

  const getTitle = (path) => {
    if (TITLES[path]) return TITLES[path];
    if (path.startsWith("/admin/users/")) return "Customer Details";
    if (path.startsWith("/admin/bookings/")) return "Booking Details";
    if (path.startsWith("/admin/payments/")) return "Payment Details";
    return "Admin";
  };

  const title = getTitle(pathname);

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        collapsed={collapsed}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          title={title}
          onMenuClick={() => setMobileOpen(true)}
          onToggleCollapse={() => setCollapsed((v) => !v)}
        />
        <main className="flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
