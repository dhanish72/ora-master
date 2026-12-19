import { useEffect, useState } from "react";
import { Link, NavLink } from "react-router-dom";

import { ButtonLink } from "@/components/ui/Button";
import { OraWordmark } from "@/components/ui/Brand";
import { useAuth, homePathFor } from "@/features/auth/AuthContext";
import { cn } from "@/lib/cn";

const NAV = [
  { to: "/services", label: "Services" },
  { to: "/approach", label: "Approach" },
  { to: "/about", label: "About" },
  { to: "/contact", label: "Contact" },
];

export function PublicHeader() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <header className="sticky top-0 z-40 border-b border-navy-100 bg-white/95 backdrop-blur">
      <div className="ora-container flex h-18 items-center justify-between py-4">
        <OraWordmark />

        <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                cn(
                  "rounded-lg px-3.5 py-2 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-navy-50 text-navy-900"
                    : "text-steel-600 hover:bg-navy-50 hover:text-navy-900",
                )
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          {user ? (
            <ButtonLink to={homePathFor(user)} variant="dark" size="sm">
              {user.is_ora_staff ? "Operations Console" : "Client Portal"}
            </ButtonLink>
          ) : (
            <>
              <ButtonLink to="/sign-in" variant="secondary" size="sm">
                Sign In
              </ButtonLink>
              <ButtonLink to="/register" variant="dark" size="sm">
                Register
              </ButtonLink>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-label={open ? "Close menu" : "Open menu"}
          className="inline-flex size-10 items-center justify-center rounded-lg border border-navy-200 text-navy-800 md:hidden"
        >
          <svg viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.75">
            {open ? (
              <path d="M5 5l10 10M15 5L5 15" strokeLinecap="round" />
            ) : (
              <path d="M3 6h14M3 10h14M3 14h14" strokeLinecap="round" />
            )}
          </svg>
        </button>
      </div>

      {open && (
        <div className="border-t border-navy-100 bg-white md:hidden">
          <nav className="ora-container flex flex-col py-3" aria-label="Mobile">
            {NAV.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setOpen(false)}
                className="rounded-lg px-3 py-3 text-sm font-medium text-navy-800 hover:bg-navy-50"
              >
                {item.label}
              </Link>
            ))}
            <div className="mt-3 flex flex-col gap-2 border-t border-navy-100 pt-3">
              {user ? (
                <ButtonLink to={homePathFor(user)} variant="dark">
                  {user.is_ora_staff ? "Operations Console" : "Client Portal"}
                </ButtonLink>
              ) : (
                <>
                  <ButtonLink to="/sign-in" variant="secondary">
                    Sign In
                  </ButtonLink>
                  <ButtonLink to="/register" variant="dark">
                    Register
                  </ButtonLink>
                </>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}



