"use client";

import { useMemo } from "react";
import {
  ArrowUpRight,
  CheckCircle2,
  CircleDot,
  MessageSquare,
  RefreshCw,
  UserCheck,
  XCircle,
} from "lucide-react";
import type {
  IssueActivityLogRow,
  IssueEscalationRow,
  IssueResolutionRow,
  IssueStatus,
} from "@/redux/types/issue";
import { IssueStatusBadge } from "./IssueStatusBadge";

interface IssueTimelineProps {
  activityLogs?: IssueActivityLogRow[];
  escalations?: IssueEscalationRow[];
  resolutions?: IssueResolutionRow[];
}

const ACTION_LABELS: Record<string, string> = {
  CREATED: "Complaint created",
  ASSIGNED: "Assigned to department",
  ESCALATED: "Escalated",
  RESOLVED: "Marked resolved",
  REOPENED: "Reopened",
  CLOSED: "Closed",
  STATUS_CHANGED: "Status updated",
  COMMENT: "Comment added",
  MARKED: "Marked for handling",
  RELEASED: "Released",
};

function actionIcon(action: string) {
  switch (action) {
    case "CREATED":
      return CircleDot;
    case "ASSIGNED":
      return UserCheck;
    case "ESCALATED":
      return ArrowUpRight;
    case "RESOLVED":
      return CheckCircle2;
    case "REOPENED":
      return RefreshCw;
    case "CLOSED":
      return XCircle;
    case "COMMENT":
      return MessageSquare;
    case "MARKED":
    case "RELEASED":
      return UserCheck;
    default:
      return CircleDot;
  }
}

function findEscalation(
  log: IssueActivityLogRow,
  escalations: IssueEscalationRow[]
): IssueEscalationRow | undefined {
  if (log.action !== "ESCALATED") return undefined;
  const logTime = new Date(log.created_at).getTime();
  return escalations.find(
    (e) => Math.abs(new Date(e.created_at).getTime() - logTime) < 5000
  );
}

function findResolution(
  log: IssueActivityLogRow,
  resolutions: IssueResolutionRow[]
): IssueResolutionRow | undefined {
  if (log.action !== "RESOLVED") return undefined;
  const logTime = new Date(log.created_at).getTime();
  return resolutions.find(
    (r) => Math.abs(new Date(r.resolved_at).getTime() - logTime) < 5000
  );
}

export function IssueTimeline({
  activityLogs = [],
  escalations = [],
  resolutions = [],
}: IssueTimelineProps) {
  const entries = useMemo(
    () =>
      [...activityLogs].sort(
        (a, b) =>
          new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      ),
    [activityLogs]
  );

  if (!entries.length) {
    return (
      <p className="text-sm text-muted-foreground">No activity recorded yet.</p>
    );
  }

  return (
    <ol className="relative space-y-0">
      {entries.map((log, index) => {
        const Icon = actionIcon(log.action);
        const escalation = findEscalation(log, escalations);
        const resolution = findResolution(log, resolutions);
        const isLast = index === entries.length - 1;

        return (
          <li key={log.activity_id} className="relative flex gap-4 pb-8 last:pb-0">
            {!isLast && (
              <span
                className="absolute left-[11px] top-6 h-[calc(100%-8px)] w-px bg-border"
                aria-hidden
              />
            )}
            <span className="relative z-10 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border bg-background text-[#094C81]">
              <Icon className="h-3.5 w-3.5" />
            </span>
            <div className="min-w-0 flex-1 space-y-1 pt-0.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-medium">
                  {ACTION_LABELS[log.action] || log.action.replace(/_/g, " ")}
                </span>
                {log.is_automatic && (
                  <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                    Auto
                  </span>
                )}
                {log.new_status && (
                  <IssueStatusBadge status={log.new_status as IssueStatus} />
                )}
              </div>
              <p className="text-xs text-muted-foreground">
                {new Date(log.created_at).toLocaleString()}
                {log.actor?.full_name ? ` · ${log.actor.full_name}` : ""}
              </p>
              {log.previous_status &&
                log.new_status &&
                log.action === "STATUS_CHANGED" && (
                  <p className="text-xs text-muted-foreground">
                    {log.previous_status.replace(/_/g, " ")} →{" "}
                    {log.new_status.replace(/_/g, " ")}
                  </p>
                )}
              {(log.fromDepartment?.name || log.toDepartment?.name) && (
                <p className="text-xs text-muted-foreground">
                  {log.fromDepartment?.name && log.toDepartment?.name
                    ? `${log.fromDepartment.name} → ${log.toDepartment.name}`
                    : log.toDepartment?.name || log.fromDepartment?.name}
                </p>
              )}
              {escalation && (
                <div className="rounded-md border bg-muted/30 px-3 py-2 text-xs space-y-1">
                  <p>
                    <span className="font-medium">Reason:</span>{" "}
                    {escalation.escalation_reason}
                  </p>
                  {escalation.fromDepartment?.name &&
                    escalation.toDepartment?.name && (
                      <p>
                        {escalation.fromDepartment.name} →{" "}
                        {escalation.toDepartment.name}
                      </p>
                    )}
                  {escalation.note && (
                    <p className="text-muted-foreground">{escalation.note}</p>
                  )}
                </div>
              )}
              {resolution && (
                <div className="rounded-md border bg-muted/30 px-3 py-2 text-xs space-y-1">
                  <p>
                    <span className="font-medium">Action taken:</span>{" "}
                    {resolution.action_taken}
                  </p>
                  {resolution.note && (
                    <p className="text-muted-foreground">{resolution.note}</p>
                  )}
                </div>
              )}
              {log.note && !escalation?.note && !resolution?.note && (
                <p className="text-xs text-muted-foreground">{log.note}</p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
