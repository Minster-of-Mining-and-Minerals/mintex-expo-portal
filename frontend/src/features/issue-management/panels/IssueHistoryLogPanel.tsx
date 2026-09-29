"use client";

import { Clock, ArrowRight } from "lucide-react";
import { formatStatus } from "@/utils/statusFormatter";
import type {
  IssueActivityLogRow,
  IssueEscalationRow,
  IssueResolutionRow,
} from "@/redux/types/issue";
import { IssueSidePanelShell } from "../components/IssueSidePanelShell";

const ACTION_LABELS: Record<string, string> = {
  CREATED: "Complaint created",
  ASSIGNED: "Assigned to department",
  ESCALATED: "Escalated",
  RESOLVED: "Marked resolved",
  REOPENED: "Reopened",
  CLOSED: "Closed",
  ASSIGNED_TO_USER: "Assigned to user",
  USER_UNASSIGNED: "User unassigned",
  DEPARTMENT_UNASSIGNED: "Department reassigned",
  STATUS_CHANGED: "Status updated",
  COMMENT: "Comment added",
  MARKED: "Marked for handling",
  RELEASED: "Released",
};

function getStatusColor(status: string) {
  const normalized = status?.toLowerCase().replace(/_/g, " ");
  if (normalized.includes("resolved")) return "bg-green-100 text-green-800 border-green-200";
  if (normalized.includes("progress")) return "bg-cyan-100 text-cyan-800 border-cyan-200";
  if (normalized.includes("open")) return "bg-yellow-100 text-yellow-800 border-yellow-200";
  if (normalized.includes("escalat")) return "bg-purple-100 text-purple-800 border-purple-200";
  return "bg-gray-100 text-gray-800 border-gray-200";
}

function getActionColor(log: IssueActivityLogRow) {
  if (log.action === "RESOLVED") return "bg-green-50 border-green-200";
  if (log.action === "ESCALATED") return "bg-purple-50 border-purple-200";
  if (log.action === "ASSIGNED") return "bg-indigo-50 border-indigo-200";
  if (log.action === "MARKED") return "bg-violet-50 border-violet-200";
  if (log.action === "RELEASED") return "bg-slate-50 border-slate-200";
  return "bg-gray-50 border-gray-200";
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

interface IssueHistoryLogPanelProps {
  activityLogs?: IssueActivityLogRow[];
  escalations?: IssueEscalationRow[];
  onClose?: () => void;
}

export function IssueHistoryLogPanel({
  activityLogs = [],
  escalations = [],
  onClose,
}: IssueHistoryLogPanelProps) {
  const sortedLogs = [...activityLogs].sort(
    (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
  );

  return (
    <IssueSidePanelShell
      title="Complaint timeline"
      subtitle="View the history of this complaint"
      onClose={onClose}
    >
      {sortedLogs.length === 0 ? (
        <div className="text-center py-8 text-muted-foreground text-sm">
          <Clock className="w-10 h-10 mx-auto mb-2 text-gray-300" />
          <p>No history available</p>
        </div>
      ) : (
        <div className="relative px-1 my-2 pb-6">
          <div className="absolute left-5 top-2 bottom-2 w-0.5 bg-gradient-to-b from-cyan-200 via-purple-200 to-green-200" />
          <div className="space-y-4">
            {sortedLogs.map((log, index) => {
              const escalation = findEscalation(log, escalations);
              const statusLabel = log.new_status || log.previous_status || "";
              return (
                <div key={log.activity_id} className="relative flex gap-3">
                  <div className="relative w-6 h-6 shrink-0">
                    <div className="w-6 h-6 bg-[#094C81] text-white absolute text-xs top-0 -left-2 rounded-full border-2 border-white flex items-center justify-center z-10 font-semibold">
                      {index + 1}
                    </div>
                  </div>
                  <div
                    className={`flex-1 p-2 rounded-lg border -ml-2 text-sm ${getActionColor(log)}`}
                  >
                    <div className="flex justify-between items-center mb-1 gap-2">
                      <span className="font-medium text-gray-700">
                        {log.actor?.full_name || "System"}
                      </span>
                      {statusLabel && (
                        <span
                          className={`px-1.5 py-0.5 rounded-full text-[10px] font-semibold border shrink-0 ${getStatusColor(statusLabel)}`}
                        >
                          {formatStatus(statusLabel)}
                        </span>
                      )}
                    </div>
                    <div className="flex justify-between items-start gap-2 flex-wrap">
                      <p className="text-gray-800 text-xs">
                        {ACTION_LABELS[log.action] || log.action.replace(/_/g, " ")}
                      </p>
                      {escalation?.fromDepartment?.name && (
                        <div className="flex items-center gap-1 text-purple-700 bg-purple-50 p-1 rounded border border-purple-100 text-[11px]">
                          <span className="font-medium">
                            {escalation.fromDepartment.name}
                          </span>
                          <ArrowRight className="w-3 h-3" />
                          <span className="font-medium">
                            {escalation.toDepartment?.name ?? "—"}
                          </span>
                        </div>
                      )}
                    </div>
                    {(log.fromDepartment?.name || log.toDepartment?.name) &&
                      log.action === "ASSIGNED" && (
                        <p className="text-[11px] text-muted-foreground mt-1">
                          {log.fromDepartment?.name} → {log.toDepartment?.name}
                        </p>
                      )}
                    <div className="flex items-center gap-1 text-[10px] text-gray-500 mt-1">
                      <Clock className="w-3 h-3" />
                      {new Date(log.created_at).toLocaleString("en-US", {
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </IssueSidePanelShell>
  );
}
