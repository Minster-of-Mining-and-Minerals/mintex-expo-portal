"use client";

import { useGetIssueDashboardStatsQuery } from "@/redux/api/issueApi";
import { DashboardIssueSection } from "@/features/dashboard/DashboardIssueSection";

export function IssueDashboard() {
  const { data: stats, isLoading } = useGetIssueDashboardStatsQuery();

  return <DashboardIssueSection data={stats} isLoading={isLoading} compact />;
}
