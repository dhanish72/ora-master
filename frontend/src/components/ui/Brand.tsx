
import { Link } from "react-router-dom";

import lockup from "@/assets/brand/ora-lockup.png";
import { cn } from "@/lib/cn";

/** Transparent ORA logo used in navigation bars. */
export function OraMark({ className }: { className?: string }) {
  return (
    <img
      src={lockup}
      alt="Omni Risk Advisory"
      className={cn(
        "h-10 w-auto max-w-[150px] shrink-0 object-contain",
        className,
      )}
    />
  );
}

export function OraWordmark({
  to = "/",
  tone = "light",
}: {
  to?: string;
  tone?: "light" | "dark";
}) {
  return (
    <Link
      to={to}
      className="inline-flex items-center gap-3"
      aria-label="Omni Risk Advisory, home"
    >
      <OraMark />

      <span
        className={cn(
          "text-lg font-semibold tracking-tight",
          tone === "light" ? "text-navy-900" : "text-white",
        )}
      >
        Omni Risk Advisory
      </span>
    </Link>
  );
}

/** Full logo lockup, for the footer and sign-in panel. */
export function OraLockup({ className }: { className?: string }) {
  return (
    <img
      src={lockup}
      alt="Omni Risk Advisory — Independent Insight. Unbiased Protection."
      className={cn("h-auto w-56 object-contain", className)}
      width={793}
      height={478}
    />
  );
}
