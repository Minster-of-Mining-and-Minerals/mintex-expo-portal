"use client";

import { useMemo } from "react";
import { useGetIssueDashboardStatsQuery } from "@/redux/api/issueApi";
import { useGetProfileQuery } from "@/redux/api/userApi";
import { usePermissions } from "@/hooks/usePermissions";
import { DashboardIssueSection } from "@/features/dashboard/DashboardIssueSection";
import {
  buildIssueQueueStatsParams,
  ISSUE_FILTER_ALL,
  type IssueQueueView,
  type MyIssuesSubView,
} from "./utils/issueListScope";

interface IssueQueueStatsProps {
  queueView: IssueQueueView;
  mySubView?: MyIssuesSubView;
  /** Sector filter on the "all complaints" queue (defaults to all sectors). */
  sectorFilterId?: string;
}

export function IssueQueueStats({
  queueView,
  mySubView = "raised",
  sectorFilterId = ISSUE_FILTER_ALL,
}: IssueQueueStatsProps) {
  const { permissions } = usePermissions();
  const { data: profile } = useGetProfileQuery();

  const statsParams = useMemo(
    () =>
      buildIssueQueueStatsParams({
        queueView,
        mySubView: queueView === "mine" ? mySubView : undefined,
        permissions,
        profile: profile ?? null,
        sectorFilterId: queueView === "all" ? sectorFilterId : undefined,
      }),
    [queueView, mySubView, permissions, profile, sectorFilterId]
  );

  const skipStats =
    ((queueView === "mine" || queueView === "tasks") && !profile?.user_id) ||
    (queueView === "department" && !profile?.department_id);

  const { data: stats, isLoading } = useGetIssueDashboardStatsQuery(statsParams, {
    skip: skipStats,
  });

  const scopeHint =
    queueView === "tasks"
      ? "Counts reflect complaints assigned directly to you."
      : queueView === "mine"
      ? mySubView === "tasks"
        ? "Counts reflect complaints assigned directly to you."
        : "Counts reflect complaints you have raised."
      : queueView === "department"
        ? "Counts reflect complaints assigned to your department."
        : "Counts reflect complaints in your permitted structure scope.";

  return (
    <div className="space-y-2">
      <p className="text-xs text-muted-foreground">{scopeHint}</p>
      <DashboardIssueSection data={stats} isLoading={isLoading} compact />
    </div>
  );
}
