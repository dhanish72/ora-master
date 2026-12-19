import { cn } from "@/lib/cn";

type Tone = "neutral" | "info" | "success" | "warning" | "danger" | "gold";

const TONES: Record<Tone, string> = {
  neutral: "bg-navy-50 text-navy-700 ring-navy-200",
  info: "bg-action-500/10 text-action-600 ring-action-500/25",
  success: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  warning: "bg-amber-50 text-amber-800 ring-amber-200",
  danger: "bg-red-50 text-red-700 ring-red-200",
  gold: "bg-gold-100 text-gold-700 ring-gold-300",
};

/** Maps a backend status code to a sensible tone. */
export function toneForStatus(status: string): Tone {
  switch (status) {
    case "completed":
    case "accepted":
    case "paid":
    case "active":
    case "published":
    case "won":
      return "success";
    case "in_progress":
    case "sent":
    case "scheduled":
    case "awaiting_signature":
    case "partially_paid":
    case "in_review":
      return "info";
    case "on_hold":
    case "blocked":
    case "due":
    case "requested":
      return "warning";
    case "declined":
    case "cancelled":
    case "terminated":
    case "overdue":
    case "lost":
      return "danger";
    default:
      return "neutral";
  }
}

export function Badge({
  children,
  tone = "neutral",
  className,
}: {
  children: React.ReactNode;
  tone?: Tone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset",
        TONES[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function StatusBadge({ status, label }: { status: string; label: string }) {
  return <Badge tone={toneForStatus(status)}>{label}</Badge>;
}
