"use client";

import type { ReactNode } from "react";
import { format } from "date-fns";
import { Shield } from "lucide-react";
import type { Issue } from "@/redux/types/issue";
import { PriorityBadge } from "./PriorityBadge";
import { SlaCountdown } from "./SlaCountdown";
import { IssueLocationPath } from "./IssueLocationPath";
import { IssueInfoTile } from "./IssueInfoTile";
import { ESCALATION_MODE_OPTIONS } from "../priority/priorityFormTypes";
import { ClosureMediaPreview } from "@/features/event-management/ClosureMediaPreview";
import { Badge } from "@/components/ui/badge";

function MetaCell({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="min-w-0">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <p
        className="text-sm text-foreground truncate"
        title={typeof value === "string" ? value : undefined}
      >
        {value}
      </p>
    </div>
  );
}

interface IssueDetailOverviewProps {
  issue: Issue;
}

export function IssueDetailOverview({ issue }: IssueDetailOverviewProps) {
  const policy = issue.escalation_rule_snapshot;
  const policyLabel =
    ESCALATION_MODE_OPTIONS.find((o) => o.value === policy?.escalation_mode)?.label ||
    policy?.escalation_mode;

  const submittedAt = issue.submitted_at || issue.created_at;
  const submittedByName =
    issue.submitted_by_full_name || issue.raisedBy?.full_name || "—";

  return (
    <div className="rounded-lg border border-border p-3 space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {issue.ticket_number && (
          <Badge variant="outline" className="font-mono text-xs">
            {issue.ticket_number}
          </Badge>
        )}
        {issue.category?.name && (
          <Badge variant="secondary">{issue.category.name}</Badge>
        )}
        <PriorityBadge priority={issue.priority} />
        <SlaCountdown slaDueAt={issue.sla_due_at} status={issue.status} />
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-3 gap-y-2">
        <MetaCell label="Customer" value={issue.customer_full_name || "—"} />
        <MetaCell label="Phone" value={issue.customer_phone_number || "—"} />
        <MetaCell
          label="Category"
          value={issue.category?.name || "—"}
        />
        <MetaCell
          label="Structure"
          value={issue.currentStructure?.name || issue.structure?.name || "—"}
        />
        <MetaCell
          label="Department"
          value={issue.currentDepartment?.name || issue.originDepartment?.name || "—"}
        />
        {(issue.assignedUsers?.length ?? 0) > 0 ? (
          <MetaCell
            label="Assigned to"
            value={issue.assignedUsers!.map((u) => u.full_name).join(", ")}
          />
        ) : null}
        {policy && (
          <MetaCell
            label="Escalation policy"
            value={
              <span className="inline-flex items-center gap-1">
                <Shield className="h-3 w-3 text-primary shrink-0" />
                {policyLabel}
                {policy.auto_escalate_enabled
                  ? ` · ${policy.auto_escalate_after_hours}h auto`
                  : ""}
              </span>
            }
          />
        )}
      </div>

      <IssueLocationPath issue={issue} variant="inline" />

      <div className="rounded-md border border-dashed border-border/80 bg-muted/20 p-3 space-y-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Submission audit
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-3 gap-y-2">
          <MetaCell label="Submitted by" value={submittedByName} />
          <MetaCell label="User ID" value={issue.raised_by_user_id || "—"} />
          <MetaCell
            label="Sector"
            value={issue.submitted_by_sector_name || issue.structure?.name || "—"}
          />
          <MetaCell
            label="Department"
            value={
              issue.submitted_by_department_name ||
              issue.originDepartment?.name ||
              "—"
            }
          />
          <MetaCell
            label="Position / role"
            value={issue.submitted_by_role_name || "—"}
          />
          <MetaCell
            label="Submitted at"
            value={
              submittedAt
                ? format(new Date(submittedAt), "MMM d, yyyy · h:mm a")
                : "—"
            }
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2">
        <IssueInfoTile title="Reason">{issue.reason}</IssueInfoTile>
      </div>

      {(issue.attachments?.length ?? 0) > 0 && (
        <div>
          <p className="text-xs font-semibold text-foreground mb-2">
            Attachments ({issue.attachments!.length})
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {issue.attachments!.map((row) =>
              row.attachment ? (
                <ClosureMediaPreview
                  key={row.issue_attachment_id}
                  fileName={row.attachment.file_name}
                  filePath={row.attachment.file_path}
                />
              ) : null
            )}
          </div>
        </div>
      )}
    </div>
  );
}
