"use client";

import { IssueListView } from "@/features/issue-management/IssueListView";
import { IssueRouteGuard } from "@/features/issue-management/IssueRouteGuard";

export default function MyIssuesPage() {
  return (
    <IssueRouteGuard anyPermissions={["ISSUES:READ"]} fallbackHref="/profile">
      <IssueListView queueView="mine" />
    </IssueRouteGuard>
  );
}
