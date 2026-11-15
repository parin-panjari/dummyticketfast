import { NavLink, Link } from "react-router-dom";
import Icon from "./Icon";
import { navGroups } from "./adminNav";

export default function Sidebar({ open, onClose, collapsed }) {
  return (
    <>
      {/* Mobile backdrop */}
      {open && (
        <div
          className="fixed inset-0 z-30 bg-ink/40 lg:hidden"
          onClick={onClose}
          aria-hidden
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex flex-col bg-brand-950 text-brand-100 transition-all duration-200 lg:sticky lg:top-0 lg:bottom-auto lg:h-screen lg:self-start lg:translate-x-0 ${
          collapsed ? "lg:w-20" : "lg:w-64"
        } w-64 ${open ? "translate-x-0" : "-translate-x-full"}`}
      >
        {/* Brand */}
        <div className={`flex h-16 items-center gap-2 ${collapsed ? "justify-center px-0" : "px-5"}`}>
          <Link to="/admin" className="flex items-center gap-2">
            <span className="grid h-9 w-9 flex-shrink-0 place-items-center rounded-xl bg-white/10">
              <svg viewBox="0 0 24 24" className="h-5 w-5 text-white" fill="currentColor">
                <path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5L21 16z" />
              </svg>
            </span>
            {!collapsed && (
              <span className="text-lg font-extrabold tracking-tight text-white">
                Dummy<span className="text-brand-300">Flight</span>
              </span>
            )}
          </Link>
        </div>

        {/* Nav */}
        <nav className={`flex-1 overflow-y-auto py-4 ${collapsed ? "px-2" : "px-3"}`}>
          {navGroups.map((group) => (
            <div key={group.title} className="mb-6">
              {!collapsed && (
                <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-brand-300/70">
                  {group.title}
                </p>
              )}
              <ul className="space-y-1">
                {group.items.map((item) => (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      end={item.end}
                      onClick={onClose}
                      className={({ isActive }) =>
                        `group flex items-center rounded-xl text-sm font-medium transition ${
                          collapsed ? "justify-center p-2.5" : "gap-3 px-3 py-2.5"
                        } ${
                          isActive
                            ? "bg-white text-brand-900 shadow-sm"
                            : "text-brand-100/80 hover:bg-white/10 hover:text-white"
                        }`
                      }
                      title={collapsed ? item.label : undefined}
                    >
                      <Icon name={item.icon} className="h-5 w-5 flex-shrink-0" />
                      {!collapsed && (
                        <>
                          <span className="flex-1">{item.label}</span>
                          {item.badge && (
                            <span className="rounded-full bg-white/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-brand-100 group-[.text-brand-900]:bg-brand-100">
                              {item.badge}
                            </span>
                          )}
                        </>
                      )}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </aside>
    </>
  );
}
