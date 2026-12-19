import { useState } from "react";
import { NavLink, Outlet } from "react-router-dom";

import { OraMark } from "@/components/ui/Brand";
import { useAuth } from "@/features/auth/AuthContext";
import { cn } from "@/lib/cn";

export interface AdminNavGroup {
  label: string;
  items: Array<{ to: string; label: string; end?: boolean; managerOnly?: boolean }>;
}

/**
 * The admin console shell: a persistent sidebar, deliberately unlike the
 * operations console's top tabs.
 *
 * Operations answers "what is happening"; admin answers "what exists". The
 * two are separate surfaces so a consultant reading dashboards cannot wander
 * into record maintenance by accident, and so this console can list every
 * model without crowding the daily views.
 */
export function AdminShell({ groups }: { groups: AdminNavGroup[] }) {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const isManager = user?.is_ora_manager ?? false;

  const nav = (
    <nav aria-label="Admin sections" className="space-y-6">
      {groups.map((group) => {
        const items = group.items.filter((item) => isManager || !item.managerOnly);
        if (items.length === 0) return null;
        return (
          <div key={group.label}>
            <p className="px-3 text-xs font-semibold uppercase tracking-[0.14em] text-navy-400">
              {group.label}
            </p>
            <ul className="mt-2 space-y-0.5">
              {items.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    onClick={() => setOpen(false)}
                    className={({ isActive }) =>
                      cn(
                        "block rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                        isActive
                          ? "bg-white/15 text-white"
                          : "text-navy-200 hover:bg-white/10 hover:text-white",
                      )
                    }
                  >
                    {item.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-navy-50/60 lg:flex">
      <aside className="hidden w-64 shrink-0 flex-col bg-navy-900 px-4 py-6 lg:flex">
        <div className="mb-8 flex items-center gap-3 px-2">
          <OraMark className="bg-white/10" />
          <div className="leading-tight">
            <p className="text-sm font-semibold text-white">ORA Admin</p>
            <p className="text-xs text-navy-300">Record management</p>
          </div>
        </div>
        {nav}
        <div className="mt-auto space-y-1 border-t border-white/10 pt-4">
          <NavLink to="/ops" className="block rounded-lg px-3 py-2 text-sm text-navy-200 hover:bg-white/10 hover:text-white">
            Operations console
          </NavLink>
          <NavLink to="/" className="block rounded-lg px-3 py-2 text-sm text-navy-200 hover:bg-white/10 hover:text-white">
            Public website
          </NavLink>
          <button
            type="button"
            onClick={logout}
            className="block w-full rounded-lg px-3 py-2 text-left text-sm text-red-300 hover:bg-red-500/15 hover:text-red-200"
          >
            Sign out
          </button>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="flex h-16 items-center justify-between gap-4 border-b border-navy-100 bg-white px-5 lg:px-8">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="rounded-lg border border-navy-200 px-3 py-2 text-sm font-semibold text-navy-800 lg:hidden"
          >
            Menu
          </button>
          <p className="hidden text-sm text-steel-600 lg:block">
            Signed in as <span className="font-medium text-navy-900">{user?.full_name}</span>
            {" · "}
            {user?.role_display}
          </p>
          <span
            className={cn(
              "rounded-full px-3 py-1 text-xs font-semibold",
              isManager ? "bg-action-500/10 text-action-700" : "bg-amber-100 text-amber-800",
            )}
          >
            {isManager ? "Full access" : "Limited access"}
          </span>
        </header>

        {open && (
          <div className="fixed inset-0 z-40 lg:hidden">
            <button
              type="button"
              aria-label="Close menu"
              className="absolute inset-0 bg-navy-950/50"
              onClick={() => setOpen(false)}
            />
            <div className="relative h-full w-72 overflow-y-auto bg-navy-900 px-4 py-6">{nav}</div>
          </div>
        )}

        <main className="px-5 py-8 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
