"use client";

import { IssueListView } from "@/features/issue-management/IssueListView";
import { IssueRouteGuard } from "@/features/issue-management/IssueRouteGuard";

export default function AllIssuesPage() {
  return (
    <IssueRouteGuard
      allPermissions={["ISSUES:READ_ALL"]}
      fallbackHref="/complaints/mine"
    >
      <IssueListView queueView="all" />
    </IssueRouteGuard>
  );
}
