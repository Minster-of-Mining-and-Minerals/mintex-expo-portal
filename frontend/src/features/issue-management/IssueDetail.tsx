"use client";

import { useState, useEffect, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import { Link } from "@/i18n/navigation";
import { AnimatePresence } from "framer-motion";
import { ArrowLeft, Bookmark, Check, Lock, Unlock } from "lucide-react";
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
import { IssueDetailRecords } from "./components/IssueDetailRecords";
import { ResolutionPreview } from "./panels/ResolutionPreview";
import { EscalationPreview } from "./panels/EscalationPreview";
import { AssignPreview } from "./panels/AssignPreview";
import { IssueHistoryLogPanel } from "./panels/IssueHistoryLogPanel";
import type { PermissionKey } from "@/lib/permissions";
import {
  canReopenIssueNow,
  formatReopenCountdown,
  formatReopenWindow,
  getReopenAvailableAt,
  getReopenPolicyFromIssue,
} from "@/utils/issueReopenWindow";
type IssueAction = "resolve" | "escalate" | "assign" | null;

const TERMINAL_STATUSES = ["RESOLVED", "CLOSED"];
const MARKABLE_STATUSES = ["OPEN", "IN_PROGRESS", "ASSIGNED", "ESCALATED", "REOPENED"];

export default function IssueDetail() {
  const params = useParams();
  const router = useRouter();
  const issueId = params?.id as string;
  const [selectedAction, setSelectedAction] = useState<IssueAction>(null);
  const [openTimeline, setOpenTimeline] = useState(false);
  const [reopenTick, setReopenTick] = useState(0);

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
  const canHandleIssue = canAny([
    "ISSUES:ESCALATE",
    "ISSUES:ASSIGN",
    "ISSUES:RESOLVE",
    "ISSUES:UPDATE",
  ]);
  const canClose =
    canHandleIssue && isCreator && issue?.status === "RESOLVED";
  const canReopenBase =
    canHandleIssue &&
    isCreator &&
    ["RESOLVED", "CLOSED"].includes(issue?.status || "");

  const reopenAvailableAt = useMemo(
    () => (issue ? getReopenAvailableAt(issue) : null),
    [issue, reopenTick]
  );

  const reopenWindowReady = useMemo(
    () => (issue ? canReopenIssueNow(issue) : true),
    [issue, reopenTick]
  );

  const reopenPolicyLabel = useMemo(() => {
    if (!issue) return null;
    const { value, unit } = getReopenPolicyFromIssue(issue);
    return formatReopenWindow(value, unit);
  }, [issue]);

  const canReopen = canReopenBase && reopenWindowReady;

  useEffect(() => {
    if (!canReopenBase || reopenWindowReady || !reopenAvailableAt) return;
    const id = window.setInterval(() => setReopenTick((t) => t + 1), 30_000);
    return () => window.clearInterval(id);
  }, [canReopenBase, reopenWindowReady, reopenAvailableAt]);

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

  const isAssignee = Boolean(
    issue?.assignedUsers?.some((u) => u.user_id === profile?.user_id)
  );

  useEffect(() => {
    if (!issue || !profile || canHandleIssue) return;
    if (isCreator || isAssignee) {
      router.replace(`/complaints/mine/${issueId}`);
    }
  }, [issue, profile, isCreator, isAssignee, canHandleIssue, issueId, router]);

  const handleClose = async () => {
    try {
      await closeIssue({ id: issueId }).unwrap();
      toast.success("Complaint closed");
    } catch (e: unknown) {
      toast.error(
        (e as { data?: { message?: string } })?.data?.message || "Failed to close"
      );
    }
  };

  const handleReopen = async () => {
    try {
      await reopenIssue({ id: issueId, note: "Reopened by creator" }).unwrap();
      toast.success("Complaint reopened");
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
      toast.success("Complaint marked — you can now take action");
      closePanels();
    } catch (e: unknown) {
      toast.error(
        (e as { data?: { message?: string } })?.data?.message || "Failed to mark complaint"
      );
    }
  };

  const handleRelease = async () => {
    try {
      await releaseIssue({ id: issueId }).unwrap();
      toast.success("Complaint released");
      closePanels();
    } catch (e: unknown) {
      toast.error(
        (e as { data?: { message?: string } })?.data?.message ||
        "Failed to release complaint"
      );
    }
  };

  const selectAction = (action: IssueAction) => {
    if (!isMarkedByMe) {
      toast.error("Mark this complaint before taking an action");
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
          <ArrowLeft className="h-4 w-4" /> Back to complaints
        </Link>
        <p className="text-muted-foreground">Loading…</p>
      </div>
    );
  }

  const escalations = [...(issue.escalations ?? [])].sort(
    (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
  );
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
        ? "Mark the complaint first to assign it."
        : canAssignAction
          ? "Delegate this complaint to a child department in your structure."
          : "Assignment is not available for this complaint.",
      enabled: Boolean(canAssignAction),
      permission: ["ISSUES:ASSIGN"],
    },
    {
      key: "resolve",
      label: "Resolve complaint",
      desc: !isMarkedByMe
        ? "Mark the complaint first to resolve it."
        : canResolveAction
          ? "Document the action taken to mark this complaint as resolved."
          : "Resolution is not available for this complaint.",
      enabled: Boolean(canResolveAction),
      permission: ["ISSUES:RESOLVE"],
    },
    {
      key: "escalate",
      label: "Escalate complaint",
      desc: !isMarkedByMe
        ? "Mark the complaint first to escalate it."
        : canEscalateAction
          ? "Escalate when the complaint needs attention from a parent department."
          : "Escalation is not available for this complaint.",
      enabled: Boolean(canEscalateAction),
      permission: ["ISSUES:ESCALATE"],
    },
  ];

  if (isCreator && !canHandleIssue) {
    return (
      <div className="p-6">
        <p className="text-muted-foreground">Redirecting to your complaint view…</p>
      </div>
    );
  }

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
                <ArrowLeft className="h-4 w-4" /> Back to complaints
              </Link>
              <h1 className="text-2xl font-semibold text-foreground font-mono">
                {issue.ticket_number || issue.title}
              </h1>
              <p className="text-sm text-muted-foreground mt-1">
                {issue.customer_full_name}
                {issue.category?.name ? ` · ${issue.category.name}` : ""}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">
                Submitted by {issue.submitted_by_full_name || issue.raisedBy?.full_name}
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
                  Close complaint
                </Button>
              )}
              {canReopenBase && (
                <div className="flex flex-col items-end gap-1">
                  <Button
                    variant="outline"
                    onClick={handleReopen}
                    disabled={reopening || !canReopen}
                    size="sm"
                    title={
                      !reopenWindowReady && reopenAvailableAt
                        ? `Reopen available ${reopenAvailableAt.toLocaleString()}`
                        : undefined
                    }
                  >
                    Reopen
                  </Button>
                  {!reopenWindowReady && reopenAvailableAt && (
                    <span className="text-xs text-muted-foreground">
                      {formatReopenCountdown(reopenAvailableAt)}
                      {reopenPolicyLabel && reopenPolicyLabel !== "No waiting period"
                        ? ` · ${reopenPolicyLabel} after closure`
                        : ""}
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="space-y-3">
            <IssueDetailOverview issue={issue} />
            <IssueDetailRecords issue={issue} />
          </div>

          {!TERMINAL_STATUSES.includes(issue.status) && canHandleIssue && (
            <div className="mt-5 space-y-3">
              {isMarkedByOther && (
                <div className="rounded-lg border border-border bg-muted px-4 py-3 text-sm">
                  <p className="font-semibold flex items-center gap-2">
                    <Lock className="h-4 w-4" />
                    Complaint in progress by another user
                  </p>
                  <p className="mt-1">
                    {issue.markedBy?.full_name || "Another user"} marked this complaint on{" "}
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
                    <p className="font-semibold text-foreground">You are handling this complaint</p>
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
                      Mark this complaint to lock it to you and set status to pending. Other
                      users cannot act until you release or finish.
                    </p>
                  </div>
                  <Button onClick={handleMark} disabled={marking}>
                    <Bookmark className="h-4 w-4 mr-1" />
                    {marking ? "Marking…" : "Mark complaint"}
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
