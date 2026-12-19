import { useState } from "react";
import { NavLink, Outlet } from "react-router-dom";

import { OraMark } from "@/components/ui/Brand";
import { useAuth } from "@/features/auth/AuthContext";
import { cn } from "@/lib/cn";

export interface NavItem {
  to: string;
  label: string;
  end?: boolean;
}

export function AppShell({
  navItems,
  workspaceLabel,
  workspaceNote,
}: {
  navItems: NavItem[];
  workspaceLabel: string;
  workspaceNote: string;
}) {
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-navy-50/50">
      <header className="bg-navy-900 text-white">
        <div className="ora-container flex h-16 items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <OraMark className="bg-white/10" />
            <div className="leading-tight">
              <p className="text-sm font-semibold">{workspaceLabel}</p>
              <p className="text-xs text-navy-300">{workspaceNote}</p>
            </div>
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((value) => !value)}
              aria-expanded={menuOpen}
              className="flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-sm hover:bg-white/10"
            >
              <span
                aria-hidden="true"
                className="flex size-8 items-center justify-center rounded-full bg-white/15 text-xs font-semibold"
              >
                {initials(user?.full_name ?? "")}
              </span>
              <span className="hidden text-left sm:block">
                <span className="block text-sm font-medium">{user?.full_name}</span>
                <span className="block text-xs text-navy-300">{user?.role_display}</span>
              </span>
              <svg viewBox="0 0 20 20" className="size-4 text-navy-300" fill="none" stroke="currentColor" strokeWidth="1.75">
                <path d="M6 8l4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>

            {menuOpen && (
              <>
                <button
                  type="button"
                  aria-hidden="true"
                  tabIndex={-1}
                  className="fixed inset-0 z-10 cursor-default"
                  onClick={() => setMenuOpen(false)}
                />
                <div className="absolute right-0 z-20 mt-2 w-60 overflow-hidden rounded-xl border border-navy-100 bg-white py-1.5 text-navy-900 shadow-lg">
                  <div className="border-b border-navy-100 px-4 py-3">
                    <p className="truncate text-sm font-medium">{user?.email}</p>
                    {user?.organisation && (
                      <p className="mt-0.5 truncate text-xs text-steel-500">
                        {user.organisation.name}
                      </p>
                    )}
                  </div>
                  {user?.is_ora_staff && (
                    <NavLink
                      to="/admin"
                      className="block px-4 py-2.5 text-sm hover:bg-navy-50"
                      onClick={() => setMenuOpen(false)}
                    >
                      Admin console
                    </NavLink>
                  )}
                  <NavLink
                    to="/"
                    className="block px-4 py-2.5 text-sm hover:bg-navy-50"
                    onClick={() => setMenuOpen(false)}
                  >
                    Public website
                  </NavLink>
                  <button
                    type="button"
                    onClick={logout}
                    className="block w-full px-4 py-2.5 text-left text-sm text-red-600 hover:bg-red-50"
                  >
                    Sign out
                  </button>
                </div>
              </>
            )}
          </div>
        </div>

        <nav className="border-t border-white/10" aria-label="Workspace">
          <div className="ora-container flex gap-1 overflow-x-auto py-2">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    "shrink-0 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors",
                    isActive ? "bg-white text-navy-900" : "text-navy-200 hover:bg-white/10 hover:text-white",
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
          </div>
        </nav>
      </header>

      <main className="ora-container py-8">
        <Outlet />
      </main>
    </div>
  );
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "–";
  return (parts[0][0] + (parts.at(-1)?.[0] ?? "")).toUpperCase();
}
