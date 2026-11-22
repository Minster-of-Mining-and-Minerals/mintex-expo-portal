import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { formatStatus } from "@/utils/statusFormatter";

/**
 * One status colour map for the whole app (design system §2).
 * Status is always shown as text + colour, never colour alone.
 */
export type StatusTone =
  | "success"
  | "info"
  | "warning"
  | "danger"
  | "returned"
  | "neutral";

const EXACT: Record<string, StatusTone> = {
  inactive: "neutral",
  not_started: "neutral",
  pending: "neutral",
  draft: "neutral",
  upcoming: "neutral",
  scheduled: "neutral",
  unpaid: "warning",
};

/** Checked in order — the first group that matches wins. */
const CONTAINS: [StatusTone, string[]][] = [
  ["danger", ["reject", "fail", "cancel", "overdue", "absent", "error", "declin", "block", "suspend", "expired", "no_show"]],
  ["returned", ["return", "reopen", "sent_back", "revision"]],
  ["warning", ["late", "escalat", "needs", "hold", "partial", "waitlist", "warning", "expiring"]],
  ["success", ["complete", "approve", "accept", "active", "present", "confirm", "paid", "resolve", "checked_in", "check_in", "publish", "submit", "done", "fulfil", "deliver", "attend", "sent", "success", "closed"]],
  ["info", ["progress", "ongoing", "open", "review", "processing", "live", "running"]],
];

export function getStatusTone(status: string | null | undefined): StatusTone {
  const normalized = (status ?? "").toLowerCase().trim().replace(/[-\s]+/g, "_");
  if (!normalized) return "neutral";
  if (EXACT[normalized]) return EXACT[normalized];
  // "not_attended", "unconfirmed", "unpublished"… are not done (but "under_review" is in review).
  if (normalized.startsWith("not_") || /^un(?!der)/.test(normalized)) return "neutral";
  for (const [tone, keys] of CONTAINS) {
    if (keys.some((key) => normalized.includes(key))) return tone;
  }
  return "neutral";
}

const DOT_COLOR: Record<StatusTone, string> = {
  success: "bg-green-700",
  info: "bg-sky-600",
  warning: "bg-amber-500",
  danger: "bg-red-700",
  returned: "bg-violet-600",
  neutral: "bg-slate-400",
};

export interface StatusBadgeProps {
  status: string | null | undefined;
  /** Text to show; defaults to a readable version of `status`. */
  label?: string;
  /** Override the colour picked from the status. */
  tone?: StatusTone;
  /** Small dot + text (tables) instead of a chip. */
  dot?: boolean;
  className?: string;
}

export function StatusBadge({ status, label, tone, dot = false, className }: StatusBadgeProps) {
  const resolvedTone = tone ?? getStatusTone(status);
  const text = label ?? (status ? formatStatus(status) : "—");

  if (dot) {
    return (
      <span className={cn("inline-flex items-center gap-1.5 text-sm text-slate-700", className)}>
        <span className={cn("h-2 w-2 shrink-0 rounded-full", DOT_COLOR[resolvedTone])} aria-hidden="true" />
        {text}
      </span>
    );
  }

  return (
    <Badge variant={resolvedTone} className={className}>
      {text}
    </Badge>
  );
}

export default StatusBadge;
