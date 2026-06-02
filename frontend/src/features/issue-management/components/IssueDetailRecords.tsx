"use client";

import { format } from "date-fns";
import { Badge } from "@/components/ui/badge";
import { IssueRecordSection } from "./IssueRecordSection";
import { IssueInfoTile } from "./IssueInfoTile";
import { ClosureMediaPreview } from "@/features/event-management/ClosureMediaPreview";
import type { Issue, IssueEscalationRow } from "@/redux/types/issue";

function escalationDirectionLabel(direction: IssueEscalationRow["direction"]) {
  switch (direction) {
    case "UP":
      return "Escalated up";
    case "DOWN":
      return "Escalated down";
    case "ASSIGN":
      return "Assigned";
    case "AUTO":
      return "Auto-escalated";
    default:
      return direction;
  }
}

interface IssueDetailRecordsProps {
  issue: Issue;
}

export function IssueDetailRecords({ issue }: IssueDetailRecordsProps) {
  const escalations = [...(issue.escalations ?? [])].sort(
    (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
  );
  const resolutions = issue.resolutions ?? [];

  const escalationItems = escalations.map((e) => ({
    ...e,
    id: e.escalation_id,
  }));
  const resolutionItems = resolutions.map((r) => ({
    ...r,
    id: r.resolution_id,
  }));

  return (
    <>
      <IssueRecordSection
        key={`esc-${issue.issue_id}`}
        title="Escalations"
        subtitle="Escalation path, reasons, and supporting files"
        accent="purple"
        items={escalationItems}
        defaultExpandedIds={
          escalations.length
            ? [escalations[escalations.length - 1].escalation_id]
            : []
        }
        attachmentCount={(esc) =>
          esc.attachments?.filter((a) => a.attachment).length ?? 0
        }
        renderHeader={(esc) => (
          <>
            <p className="text-sm font-semibold text-foreground truncate">
              {esc.fromDepartment?.name || "—"} → {esc.toDepartment?.name || "—"}
            </p>
            <div className="flex flex-wrap items-center gap-2 mt-0.5">
              <Badge variant="outline" className="text-[10px] h-5 px-1.5">
                {escalationDirectionLabel(esc.direction)}
              </Badge>
              <span className="text-xs text-muted-foreground">
                {esc.escalatedBy?.full_name || "System"}
                {esc.is_automatic ? " · auto" : ""} ·{" "}
                {format(new Date(esc.created_at), "MMM d, h:mm a")}
              </span>
            </div>
          </>
        )}
        renderBody={(esc) => (
          <div className="space-y-2">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              <IssueInfoTile title="Escalation reason">
                {esc.escalation_reason}
              </IssueInfoTile>
              {esc.note ? <IssueInfoTile title="Note">{esc.note}</IssueInfoTile> : null}
            </div>
            {(esc.attachments?.length ?? 0) > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {esc.attachments!.map((row) =>
                  row.attachment ? (
                    <ClosureMediaPreview
                      key={row.escalation_attachment_id}
                      fileName={row.attachment.file_name}
                      filePath={row.attachment.file_path}
                      compact
                    />
                  ) : null
                )}
              </div>
            )}
          </div>
        )}
      />

      <IssueRecordSection
        key={`res-${issue.issue_id}`}
        title="Resolutions"
        subtitle="All resolution attempts including after reopen"
        accent="green"
        items={resolutionItems}
        defaultExpandedIds={
          resolutions.length ? [resolutions[0].resolution_id] : []
        }
        attachmentCount={(res) =>
          res.attachments?.filter((a) => a.attachment).length ?? 0
        }
        renderHeader={(res, index) => (
          <>
            <p className="text-sm font-semibold text-foreground truncate">
              {res.resolvedBy?.full_name || "Unknown"}
              {index === 0 ? (
                <span className="ml-1.5 text-xs font-normal text-emerald-700 dark:text-emerald-400">
                  (latest)
                </span>
              ) : null}
            </p>
            <p className="text-xs text-muted-foreground mt-0.5">
              {format(new Date(res.resolved_at), "MMM d, yyyy · h:mm a")}
            </p>
          </>
        )}
        renderBody={(res) => (
          <div className="space-y-2">
            <IssueInfoTile title="Action taken">{res.action_taken}</IssueInfoTile>
            {res.note ? <IssueInfoTile title="Note">{res.note}</IssueInfoTile> : null}
            {(res.attachments?.length ?? 0) > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {res.attachments!.map((row) =>
                  row.attachment ? (
                    <ClosureMediaPreview
                      key={row.resolution_attachment_id}
                      fileName={row.attachment.file_name}
                      filePath={row.attachment.file_path}
                      compact
                    />
                  ) : null
                )}
              </div>
            )}
          </div>
        )}
      />
    </>
  );
}
