"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { Link } from "@/i18n/navigation";
import { AnimatePresence } from "framer-motion";
import { ArrowLeft, Eye } from "lucide-react";
import { useGetIssueByIdQuery } from "@/redux/api/issueApi";
import { useGetProfileQuery } from "@/redux/api/userApi";
import { usePermissions } from "@/hooks/usePermissions";
import { IssueStatusBadge } from "./components/IssueStatusBadge";
import { IssueDetailOverview } from "./components/IssueDetailOverview";
import { IssueDetailRecords } from "./components/IssueDetailRecords";
import { TimelineOpener } from "./components/TimelineOpener";
import { IssueHistoryLogPanel } from "./panels/IssueHistoryLogPanel";
import { Badge } from "@/components/ui/badge";
import {
  getDefaultIssuesListPath,
  userIsIssueTasksPrimaryUser,
} from "./utils/issueListScope";

export default function MyIssueDetail() {
  const params = useParams();
  const router = useRouter();
  const issueId = params?.id as string;
  const [openTimeline, setOpenTimeline] = useState(false);

  const { data: profile } = useGetProfileQuery();
  const { canAny, permissions } = usePermissions();
  const canHandleIssue = canAny([
    "ISSUES:ESCALATE",
    "ISSUES:ASSIGN",
    "ISSUES:RESOLVE",
    "ISSUES:UPDATE",
  ]);
  const { data: issue, isLoading, isError } = useGetIssueByIdQuery(issueId, {
    skip: !issueId,
  });

  const isOwner =
    Boolean(profile?.user_id) &&
    Boolean(issue?.raised_by_user_id) &&
    profile?.user_id === issue?.raised_by_user_id;

  const isAssignee = Boolean(
    profile?.user_id &&
      (issue?.assigned_to_user_id === profile.user_id ||
        issue?.assignedUsers?.some((u) => u.user_id === profile.user_id))
  );

  const listHref = userIsIssueTasksPrimaryUser(permissions)
    ? "/complaints/tasks"
    : getDefaultIssuesListPath(permissions, profile?.department_id);

  const canView = isOwner || isAssignee;

  useEffect(() => {
    if (!isLoading && issue && profile) {
      if (isAssignee && canHandleIssue) {
        router.replace(`/complaints/${issueId}`);
        return;
      }
      if (!canView) {
        router.replace(listHref);
      }
    }
  }, [
    isLoading,
    issue,
    profile,
    isOwner,
    isAssignee,
    canView,
    canHandleIssue,
    issueId,
    router,
    listHref,
  ]);

  if (isLoading || !issue) {
    return (
      <div className="p-6">
        <Link
          href={listHref}
          className="text-sm text-primary flex items-center gap-1 mb-4"
        >
          <ArrowLeft className="h-4 w-4" />{" "}
          {isAssignee && !isOwner ? "Back to my tasks" : "Back to my complaints"}
        </Link>
        <p className="text-muted-foreground">
          {isError ? "Unable to load this complaint." : "Loading…"}
        </p>
      </div>
    );
  }

  if (!canView) {
    return (
      <div className="p-6">
        <p className="text-muted-foreground">Redirecting…</p>
      </div>
    );
  }

  return (
    <div className="p-4 space-y-4 min-h-screen bg-muted/30">
      <div className="w-full mx-auto bg-card shadow-md rounded-xl border border-border p-4 relative overflow-hidden min-h-[480px]">
        <div
          className={`w-full transition-all duration-500 ease-in-out ${
            openTimeline ? "lg:pr-[360px]" : ""
          }`}
        >
          <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
            <div>
              <Link
                href={listHref}
                className="text-sm text-primary flex items-center gap-1 mb-2"
              >
                <ArrowLeft className="h-4 w-4" />{" "}
                {isAssignee && !isOwner ? "Back to my tasks" : "Back to my complaints"}
              </Link>
              <h1 className="text-2xl font-semibold text-foreground font-mono">
                {issue.ticket_number || issue.title}
              </h1>
              <p className="text-sm text-muted-foreground mt-1">
                {issue.customer_full_name}
                {issue.category?.name ? ` · ${issue.category.name}` : ""}
              </p>
              <p className="text-sm text-muted-foreground mt-1">
                {isAssignee && !isOwner
                  ? "Assigned to you · view only"
                  : "Complaint you raised · view only"}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="secondary" className="gap-1 font-normal">
                <Eye className="h-3.5 w-3.5" />
                View only
              </Badge>
              <IssueStatusBadge status={issue.status} />
              {!openTimeline && (
                <TimelineOpener onOpen={() => setOpenTimeline(true)} />
              )}
            </div>
          </div>

          <div className="rounded-lg border border-border bg-muted/30 px-4 py-3 text-sm text-muted-foreground mb-4">
            {isAssignee && !isOwner
              ? "This complaint was assigned to you. You can track progress here; operational actions are handled by your department."
              : "You can track progress here. Marking, escalation, resolution, and closing are handled by your department. When a complaint is resolved, your team will complete closure."}
          </div>

          <div className="space-y-3">
            <IssueDetailOverview issue={issue} />
            <IssueDetailRecords issue={issue} />
          </div>
        </div>

        <AnimatePresence>
          {openTimeline && (
            <IssueHistoryLogPanel
              activityLogs={issue.activityLogs}
              escalations={issue.escalations}
              onClose={() => setOpenTimeline(false)}
            />
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
