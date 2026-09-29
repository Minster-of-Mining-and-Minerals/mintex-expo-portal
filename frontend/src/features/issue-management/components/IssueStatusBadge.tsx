"use client";

import { Badge } from "@/components/ui/badge";
import type { IssueStatus } from "@/redux/types/issue";

const STATUS_STYLES: Record<IssueStatus, string> = {
  OPEN: "bg-golden-600",
  IN_PROGRESS: "bg-sky-600",
  ASSIGNED: "bg-indigo-600",
  ESCALATED: "bg-amber-600",
  RESOLVED: "bg-emerald-600",
  REOPENED: "bg-orange-600",
  CLOSED: "bg-slate-600",
  PENDING: "bg-violet-600",
};

export function IssueStatusBadge({ status }: { status: IssueStatus }) {
  return (
    <Badge className={`text-white ${STATUS_STYLES[status] || "bg-gray-600"}`}>
      {status.replace(/_/g, " ")}
    </Badge>
  );
}
