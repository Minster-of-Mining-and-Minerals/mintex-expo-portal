import type { Issue, IssuePriority, IssuePrioritySnapshot } from "@/redux/types/issue";

export type ReopenAfterUnit = "HOUR" | "DAY" | "WEEK";

export type ReopenPolicySource =
  | Pick<IssuePriority, "reopen_after_value" | "reopen_after_unit">
  | Pick<IssuePrioritySnapshot, "reopen_after_value" | "reopen_after_unit">
  | null
  | undefined;

const UNIT_MS: Record<ReopenAfterUnit, number> = {
  HOUR: 60 * 60 * 1000,
  DAY: 24 * 60 * 60 * 1000,
  WEEK: 7 * 24 * 60 * 60 * 1000,
};

export function formatReopenWindow(
  value?: number | null,
  unit?: ReopenAfterUnit | null
): string {
  if (value == null || !unit) return "No waiting period";
  const n = Number(value);
  if (unit === "HOUR") return n === 1 ? "1 Hour" : `${n} Hours`;
  if (unit === "DAY") return n === 1 ? "1 Day" : `${n} Days`;
  return n === 1 ? "1 Week" : `${n} Weeks`;
}

function reopenWindowMs(value?: number | null, unit?: ReopenAfterUnit | null): number {
  const n = Number(value);
  if (!n || n < 1 || !unit || !UNIT_MS[unit]) return 0;
  return n * UNIT_MS[unit];
}

export function getReopenPolicyFromIssue(issue: Issue): {
  value: number | null;
  unit: ReopenAfterUnit | null;
} {
  const snap = issue.escalation_rule_snapshot;
  if (snap?.reopen_after_value != null && snap?.reopen_after_unit) {
    return {
      value: snap.reopen_after_value,
      unit: snap.reopen_after_unit as ReopenAfterUnit,
    };
  }
  const p = issue.priority;
  return {
    value: p?.reopen_after_value ?? null,
    unit: (p?.reopen_after_unit as ReopenAfterUnit) ?? null,
  };
}

export function getReopenReferenceAt(issue: Issue): Date | null {
  if (issue.status === "CLOSED" && issue.closed_at) {
    return new Date(issue.closed_at);
  }
  if (issue.status === "RESOLVED") {
    const resolutions = issue.resolutions;
    if (resolutions?.length) {
      const latest = [...resolutions].sort(
        (a, b) =>
          new Date(b.resolved_at).getTime() - new Date(a.resolved_at).getTime()
      )[0];
      if (latest?.resolved_at) return new Date(latest.resolved_at);
    }
    if (issue.updated_at) return new Date(issue.updated_at);
  }
  return null;
}

export function getReopenAvailableAt(issue: Issue): Date | null {
  const referenceAt = getReopenReferenceAt(issue);
  if (!referenceAt) return null;

  const { value, unit } = getReopenPolicyFromIssue(issue);
  const ms = reopenWindowMs(value, unit);
  if (!ms) return referenceAt;
  return new Date(referenceAt.getTime() + ms);
}

export function canReopenIssueNow(issue: Issue): boolean {
  const availableAt = getReopenAvailableAt(issue);
  if (!availableAt) return true;
  return Date.now() >= availableAt.getTime();
}

export function formatReopenCountdown(availableAt: Date): string {
  const diff = availableAt.getTime() - Date.now();
  if (diff <= 0) return "Available now";
  const hours = Math.floor(diff / UNIT_MS.HOUR);
  const days = Math.floor(diff / UNIT_MS.DAY);
  if (days >= 1) {
    const remHours = Math.floor((diff % UNIT_MS.DAY) / UNIT_MS.HOUR);
    return remHours > 0 ? `${days}d ${remHours}h remaining` : `${days}d remaining`;
  }
  if (hours >= 1) {
    const mins = Math.floor((diff % UNIT_MS.HOUR) / (60 * 1000));
    return mins > 0 ? `${hours}h ${mins}m remaining` : `${hours}h remaining`;
  }
  const mins = Math.max(1, Math.floor(diff / (60 * 1000)));
  return `${mins}m remaining`;
}
