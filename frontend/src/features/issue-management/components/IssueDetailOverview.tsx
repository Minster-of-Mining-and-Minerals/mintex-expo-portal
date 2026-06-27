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
import {
  IssueAttachmentCard,
  ISSUE_ATTACHMENT_GRID_CLASS,
} from "./IssueAttachmentCard";
import { Badge } from "@/components/ui/badge";
import { hasDisplayValue } from "./issueDetailUtils";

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
    issue.submitted_by_full_name || issue.raisedBy?.full_name || null;

  const assignedToNames =
    issue.assignedUsers?.map((u) => u.full_name).filter(Boolean).join(", ") || null;

  const submissionAuditFields = [
    { label: "Submitted by", value: submittedByName },
    {
      label: "Sector",
      value: issue.submitted_by_sector_name || issue.structure?.name,
    },
    {
      label: "Department",
      value: issue.submitted_by_department_name || issue.originDepartment?.name,
    },
    { label: "Position / role", value: issue.submitted_by_role_name },
    {
      label: "Submitted at",
      value: submittedAt
        ? format(new Date(submittedAt), "MMM d, yyyy · h:mm a")
        : null,
    },
  ].filter((field) => hasDisplayValue(field.value));

  const overviewFields = [
    { label: "Customer", value: issue.customer_full_name },
    { label: "Phone", value: issue.customer_phone_number },
    { label: "Structure", value: issue.currentStructure?.name || issue.structure?.name },
    {
      label: "Department",
      value: issue.currentDepartment?.name || issue.originDepartment?.name,
    },
    { label: "Assigned to", value: assignedToNames },
  ].filter((field) => hasDisplayValue(field.value));

  return (
    <div className="rounded-lg border border-border p-3 space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {issue.ticket_number ? (
          <Badge variant="outline" className="font-mono text-xs">
            {issue.ticket_number}
          </Badge>
        ) : null}
        {issue.category?.name ? (
          <Badge variant="secondary">{issue.category.name}</Badge>
        ) : null}
        <PriorityBadge priority={issue.priority} />
        <SlaCountdown slaDueAt={issue.sla_due_at} status={issue.status} />
      </div>

      {overviewFields.length > 0 || policy ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-3 gap-y-2">
          {overviewFields.map((field) => (
            <MetaCell key={field.label} label={field.label} value={field.value} />
          ))}
          {policy ? (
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
          ) : null}
        </div>
      ) : null}

      <IssueLocationPath issue={issue} variant="inline" />

      {submissionAuditFields.length > 0 ? (
        <div className="rounded-md border border-dashed border-border/80 bg-muted/20 p-3 space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Submission audit
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-3 gap-y-2">
            {submissionAuditFields.map((field) => (
              <MetaCell key={field.label} label={field.label} value={field.value} />
            ))}
          </div>
        </div>
      ) : null}

      <IssueInfoTile title="Reason">{issue.reason}</IssueInfoTile>

      {(issue.attachments?.length ?? 0) > 0 ? (
        <div>
          <p className="text-xs font-semibold text-foreground mb-2">
            Attachments ({issue.attachments!.length})
          </p>
          <div className={ISSUE_ATTACHMENT_GRID_CLASS}>
            {issue.attachments!.map((row) =>
              row.attachment ? (
                <IssueAttachmentCard
                  key={row.issue_attachment_id}
                  fileName={row.attachment.file_name}
                  filePath={row.attachment.file_path}
                />
              ) : null
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
