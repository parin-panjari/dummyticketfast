import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import Icon from "./Icon";
import { useAdminAuth } from "@context/AdminAuthContext";
import useOnClickOutside from "@hooks/useOnClickOutside";

export default function Topbar({ onMenuClick, onToggleCollapse, title }) {
  const { user, logout } = useAdminAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);
  useOnClickOutside(menuRef, () => setMenuOpen(false));

  const initials = (user?.name || "A").slice(0, 2).toUpperCase();

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-slate-200 bg-white/90 px-4 backdrop-blur sm:px-6">
      {/* Mobile menu */}
      <button
        type="button"
        onClick={onMenuClick}
        className="grid h-10 w-10 place-items-center rounded-lg text-ink-soft hover:bg-slate-100 lg:hidden"
        aria-label="Open menu"
      >
        <Icon name="menu" />
      </button>

      {/* Desktop collapse */}
      <button
        type="button"
        onClick={onToggleCollapse}
        className="hidden h-10 w-10 place-items-center rounded-lg text-ink-soft hover:bg-slate-100 lg:grid"
        aria-label="Collapse sidebar"
      >
        <Icon name="menu" />
      </button>

      <h1 className="text-lg font-bold text-ink">{title}</h1>

      {/* Search */}
      <div className="ml-auto hidden items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 md:flex md:w-72">
        <Icon name="search" className="h-4 w-4 text-ink-muted" />
        <input
          type="text"
          placeholder="Search bookings, users…"
          className="w-full bg-transparent text-sm text-ink placeholder:text-slate-400 focus:outline-none"
        />
      </div>

      {/* Notifications */}
      <button
        type="button"
        className="relative ml-auto grid h-10 w-10 place-items-center rounded-lg text-ink-soft hover:bg-slate-100 md:ml-0"
        aria-label="Notifications"
      >
        <Icon name="bell" className="h-5 w-5" />
        <span className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-red-500 ring-2 ring-white" />
      </button>

      {/* Profile */}
      <div ref={menuRef} className="relative">
        <button
          type="button"
          onClick={() => setMenuOpen((v) => !v)}
          className="flex items-center gap-2 rounded-xl px-1.5 py-1.5 hover:bg-slate-100"
        >
          <span className="grid h-9 w-9 place-items-center rounded-full bg-brand-600 text-sm font-bold text-white">
            {initials}
          </span>
          <span className="hidden text-left sm:block">
            <span className="block text-sm font-semibold capitalize text-ink">
              {user?.name || "Admin"}
            </span>
            <span className="block text-xs capitalize text-ink-muted">{user?.role || ""}</span>
          </span>
        </button>

        {menuOpen && (
          <div className="absolute right-0 mt-2 w-48 rounded-xl border border-slate-100 bg-white py-1 shadow-card">
            <div className="border-b border-slate-100 px-4 py-2">
              <p className="truncate text-sm font-semibold text-ink">{user?.name}</p>
              <p className="truncate text-xs text-ink-muted">{user?.email}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                logout();
                navigate("/admin/login");
              }}
              className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm text-red-600 hover:bg-red-50"
            >
              <Icon name="logout" className="h-4 w-4" />
              Sign out
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
