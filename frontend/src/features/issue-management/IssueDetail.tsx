"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { Link } from "@/i18n/navigation";
import { AnimatePresence } from "framer-motion";
import { ArrowLeft, Bookmark, Check, Lock, Unlock } from "lucide-react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  useGetIssueByIdQuery,
  useCloseIssueMutation,
  useReopenIssueMutation,
  useMarkIssueMutation,
  useReleaseIssueMutation,
} from "@/redux/api/issueApi";
import { usePermissions } from "@/hooks/usePermissions";
import { getDefaultIssuesListPath } from "./utils/issueListScope";
import { IssueStatusBadge } from "./components/IssueStatusBadge";
import { PriorityBadge } from "./components/PriorityBadge";
import { TimelineOpener } from "./components/TimelineOpener";
import { PermissionGuard } from "@/utils/PermissionGuard";
import { toast } from "sonner";
import { useGetProfileQuery } from "@/redux/api/userApi";
import { IssueDetailOverview } from "./components/IssueDetailOverview";
import { IssueRecordSection } from "./components/IssueRecordSection";
import { IssueInfoTile } from "./components/IssueInfoTile";
import { ClosureMediaPreview } from "@/features/event-management/ClosureMediaPreview";
import { ResolutionPreview } from "./panels/ResolutionPreview";
import { EscalationPreview } from "./panels/EscalationPreview";
import { AssignPreview } from "./panels/AssignPreview";
import { IssueHistoryLogPanel } from "./panels/IssueHistoryLogPanel";
import type { PermissionKey } from "@/lib/permissions";
import type { IssueEscalationRow, IssueResolutionRow } from "@/redux/types/issue";

type IssueAction = "resolve" | "escalate" | "assign" | null;

const TERMINAL_STATUSES = ["RESOLVED", "CLOSED"];
const MARKABLE_STATUSES = ["OPEN", "IN_PROGRESS", "ASSIGNED", "ESCALATED", "REOPENED"];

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

export default function IssueDetail() {
  const params = useParams();
  const issueId = params?.id as string;
  const [selectedAction, setSelectedAction] = useState<IssueAction>(null);
  const [openTimeline, setOpenTimeline] = useState(false);

  const { data: profile } = useGetProfileQuery();
  const { data: issue, isLoading } = useGetIssueByIdQuery(issueId, {
    skip: !issueId,
  });
  const [closeIssue, { isLoading: closing }] = useCloseIssueMutation();
  const [reopenIssue, { isLoading: reopening }] = useReopenIssueMutation();
  const [markIssue, { isLoading: marking }] = useMarkIssueMutation();
  const [releaseIssue, { isLoading: releasing }] = useReleaseIssueMutation();
  const { canAny, permissions } = usePermissions();
  const issuesListHref = getDefaultIssuesListPath(
    permissions,
    profile?.department_id
  );

  const isCreator = profile?.user_id === issue?.raised_by_user_id;
  const canClose = isCreator && issue?.status === "RESOLVED";
  const canReopen = isCreator && ["RESOLVED", "CLOSED"].includes(issue?.status || "");
  const canHandleIssue = canAny([
    "ISSUES:ESCALATE",
    "ISSUES:ASSIGN",
    "ISSUES:RESOLVE",
    "ISSUES:UPDATE",
  ]);

  const isMarkedByMe =
    Boolean(issue?.marked_by_user_id) &&
    issue?.marked_by_user_id === profile?.user_id &&
    issue?.status === "PENDING";
  const isMarkedByOther =
    Boolean(issue?.marked_by_user_id) &&
    issue?.marked_by_user_id !== profile?.user_id;

  const canMarkIssue =
    canHandleIssue &&
    issue &&
    !TERMINAL_STATUSES.includes(issue.status) &&
    !isMarkedByOther &&
    !isMarkedByMe &&
    MARKABLE_STATUSES.includes(issue.status);

  const canReleaseIssue = canHandleIssue && isMarkedByMe;

  const canEscalateAction =
    issue && !TERMINAL_STATUSES.includes(issue.status) && isMarkedByMe;
  const canResolveAction =
    issue && !TERMINAL_STATUSES.includes(issue.status) && isMarkedByMe;
  const canAssignAction =
    canEscalateAction &&
    Boolean(issue?.current_assigned_structure_id) &&
    Boolean(issue?.current_assigned_department_id);

  const panelOpen = Boolean(selectedAction) || openTimeline;

  const handleClose = async () => {
    try {
      await closeIssue({ id: issueId }).unwrap();
      toast.success("Issue closed");
    } catch (e: unknown) {
      toast.error(
        (e as { data?: { message?: string } })?.data?.message || "Failed to close"
      );
    }
  };

  const handleReopen = async () => {
    try {
      await reopenIssue({ id: issueId, note: "Reopened by creator" }).unwrap();
      toast.success("Issue reopened");
    } catch (e: unknown) {
      toast.error(
        (e as { data?: { message?: string } })?.data?.message || "Failed to reopen"
      );
    }
  };

  const closePanels = () => {
    setSelectedAction(null);
    setOpenTimeline(false);
  };

  const handleMark = async () => {
    try {
      await markIssue(issueId).unwrap();
      toast.success("Issue marked — you can now take action");
      closePanels();
    } catch (e: unknown) {
      toast.error(
        (e as { data?: { message?: string } })?.data?.message || "Failed to mark issue"
      );
    }
  };

  const handleRelease = async () => {
    try {
      await releaseIssue({ id: issueId }).unwrap();
      toast.success("Issue released");
      closePanels();
    } catch (e: unknown) {
      toast.error(
        (e as { data?: { message?: string } })?.data?.message ||
        "Failed to release issue"
      );
    }
  };

  const selectAction = (action: IssueAction) => {
    if (!isMarkedByMe) {
      toast.error("Mark this issue before taking an action");
      return;
    }
    setOpenTimeline(false);
    setSelectedAction(action);
  };

  if (isLoading || !issue) {
    return (
      <div className="p-6">
        <Link
          href={issuesListHref}
          className="text-sm text-primary flex items-center gap-1 mb-4"
        >
          <ArrowLeft className="h-4 w-4" /> Back to issues
        </Link>
        <p className="text-muted-foreground">Loading…</p>
      </div>
    );
  }

  const escalations = [...(issue.escalations ?? [])].sort(
    (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
  );
  const resolutions = issue.resolutions ?? [];
  const lastEscalation = escalations[escalations.length - 1];
  const escalationFrom =
    lastEscalation?.fromDepartment?.name || issue.currentDepartment?.name;
  const escalationTo = lastEscalation?.toDepartment?.name;

  const actionButtons: {
    key: IssueAction;
    label: string;
    desc: string;
    enabled: boolean;
    permission?: PermissionKey[];
  }[] = [
    {
      key: "assign",
      label: "Assign to department",
      desc: !isMarkedByMe
        ? "Mark the issue first to assign it."
        : canAssignAction
          ? "Delegate this issue to a child department in your structure."
          : "Assignment is not available for this issue.",
      enabled: Boolean(canAssignAction),
      permission: ["ISSUES:ASSIGN"],
    },
    {
      key: "resolve",
      label: "Resolve issue",
      desc: !isMarkedByMe
        ? "Mark the issue first to resolve it."
        : canResolveAction
          ? "Document the action taken to mark this issue as resolved."
          : "Resolution is not available for this issue.",
      enabled: Boolean(canResolveAction),
      permission: ["ISSUES:RESOLVE"],
    },
    {
      key: "escalate",
      label: "Escalate issue",
      desc: !isMarkedByMe
        ? "Mark the issue first to escalate it."
        : canEscalateAction
          ? "Escalate when the issue needs attention from a parent department."
          : "Escalation is not available for this issue.",
      enabled: Boolean(canEscalateAction),
      permission: ["ISSUES:ESCALATE"],
    },
  ];

  const escalationItems = escalations.map((e) => ({
    ...e,
    id: e.escalation_id,
  }));
  const resolutionItems = resolutions.map((r) => ({
    ...r,
    id: r.resolution_id,
  }));

  return (
    <div className="p-4 space-y-4 min-h-screen bg-muted/30">
      <div className="w-full mx-auto bg-card shadow-md rounded-xl border border-border p-4 relative overflow-hidden min-h-[480px]">
        <div
          className={`w-full transition-all duration-500 ease-in-out ${panelOpen ? "lg:pr-[360px]" : ""
            }`}
        >
          <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
            <div>
              <Link
                href={issuesListHref}
                className="text-sm text-primary flex items-center gap-1 mb-2"
              >
                <ArrowLeft className="h-4 w-4" /> Back to issues
              </Link>
              <h1 className="text-2xl font-semibold text-foreground">{issue.title}</h1>
              <p className="text-sm text-muted-foreground mt-1">
                Raised by {issue.raisedBy?.full_name}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <IssueStatusBadge status={issue.status} />

              {!openTimeline && !selectedAction && (
                <TimelineOpener
                  onOpen={() => {
                    setSelectedAction(null);
                    setOpenTimeline(true);
                  }}
                />
              )}
              {canClose && (
                <Button onClick={handleClose} disabled={closing} size="sm">
                  Close issue
                </Button>
              )}
              {canReopen && (
                <Button
                  variant="outline"
                  onClick={handleReopen}
                  disabled={reopening}
                  size="sm"
                >
                  Reopen
                </Button>
              )}
            </div>
          </div>

          <div className="space-y-3">
            <IssueDetailOverview issue={issue} />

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
                    {esc.note ? (
                      <IssueInfoTile title="Note">{esc.note}</IssueInfoTile>
                    ) : null}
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
                  {res.note ? (
                    <IssueInfoTile title="Note">{res.note}</IssueInfoTile>
                  ) : null}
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
          </div>

          {!TERMINAL_STATUSES.includes(issue.status) && canHandleIssue && (
            <div className="mt-5 space-y-3">
              {isMarkedByOther && (
                <div className="rounded-lg border border-border bg-muted px-4 py-3 text-sm">
                  <p className="font-semibold flex items-center gap-2">
                    <Lock className="h-4 w-4" />
                    Issue in progress by another user
                  </p>
                  <p className="mt-1">
                    {issue.markedBy?.full_name || "Another user"} marked this issue on{" "}
                    {issue.marked_at
                      ? new Date(issue.marked_at).toLocaleString()
                      : "—"}
                    . Wait until they release it or complete an action.
                  </p>
                </div>
              )}

              {isMarkedByMe && (
                <div className="rounded-lg border border-primary/30 bg-primary/5 px-4 py-3 text-sm flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold text-foreground">You are handling this issue</p>
                    <p className="mt-1 text-muted-foreground">
                      Status is pending. Only you can escalate, assign, or resolve until
                      you release or complete an action.
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleRelease}
                    disabled={releasing}
                  >
                    <Unlock className="h-4 w-4 mr-1" />
                    {releasing ? "Releasing…" : "Release"}
                  </Button>
                </div>
              )}

              {canMarkIssue && (
                <div className="rounded-lg border border-border bg-muted/30 px-4 py-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold text-foreground">Mark before acting</p>
                    <p className="text-sm text-muted-foreground mt-1">
                      Mark this issue to lock it to you and set status to pending. Other
                      users cannot act until you release or finish.
                    </p>
                  </div>
                  <Button onClick={handleMark} disabled={marking}>
                    <Bookmark className="h-4 w-4 mr-1" />
                    {marking ? "Marking…" : "Mark issue"}
                  </Button>
                </div>
              )}
            </div>
          )}

          {!TERMINAL_STATUSES.includes(issue.status) &&
            canHandleIssue &&
            !isMarkedByOther && (
              <>
                <h3 className="text-foreground font-semibold text-base mt-4 mb-2">
                  Select action
                </h3>
                <div className="flex flex-col md:flex-row gap-2">
                  {actionButtons.map((action) => {
                    const button = (
                      <button
                        key={action.key}
                        type="button"
                        onClick={() => action.enabled && selectAction(action.key)}
                        disabled={!action.enabled}
                        className={cn(
                          "flex-1 text-left border rounded-lg p-3 transition-all relative",
                          selectedAction === action.key
                            ? "border-primary bg-accent ring-1 ring-ring"
                            : action.enabled
                              ? "border-border bg-card hover:bg-muted/50 cursor-pointer"
                              : "border-border bg-muted cursor-not-allowed opacity-60"
                        )}
                      >
                        {!action.enabled && (
                          <div className="absolute top-2 right-2">
                            <Lock className="w-4 h-4 text-muted-foreground" />
                          </div>
                        )}
                        <div className="flex items-center gap-2 mb-1">
                          <div
                            className={cn(
                              "w-5 h-5 rounded-full border-2 flex items-center justify-center",
                              selectedAction === action.key
                                ? "border-primary"
                                : "border-muted-foreground/40"
                            )}
                          >
                            {selectedAction === action.key && (
                              <Check className="w-4 h-4 text-primary" />
                            )}
                          </div>
                          <p
                            className={cn(
                              "font-semibold",
                              action.enabled ? "text-foreground" : "text-muted-foreground"
                            )}
                          >
                            {action.label}
                          </p>
                        </div>
                        <p
                          className={cn(
                            "text-sm",
                            action.enabled
                              ? "text-muted-foreground"
                              : "text-muted-foreground/70"
                          )}
                        >
                          {action.desc}
                        </p>
                      </button>
                    );

                    if (action.permission) {
                      return (
                        <PermissionGuard key={action.key} requireAll={action.permission}>
                          {button}
                        </PermissionGuard>
                      );
                    }
                    return button;
                  })}
                </div>
              </>
            )}
        </div>

        <AnimatePresence>
          {selectedAction === "resolve" && (
            <ResolutionPreview issueId={issueId} onClose={closePanels} />
          )}
          {selectedAction === "escalate" && (
            <EscalationPreview
              issueId={issueId}
              fromLabel={escalationFrom}
              toLabel={escalationTo}
              onClose={closePanels}
            />
          )}
          {selectedAction === "assign" && canAssignAction && (
            <AssignPreview
              issueId={issueId}
              structureId={issue.current_assigned_structure_id}
              currentDepartmentId={issue.current_assigned_department_id}
              currentDepartmentName={issue.currentDepartment?.name}
              onClose={closePanels}
            />
          )}
          {openTimeline && (
            <IssueHistoryLogPanel
              activityLogs={issue.activityLogs}
              escalations={issue.escalations}
              onClose={closePanels}
            />
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
