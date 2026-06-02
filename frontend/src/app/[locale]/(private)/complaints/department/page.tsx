"use client";

import { IssueListView } from "@/features/issue-management/IssueListView";
import { IssueRouteGuard } from "@/features/issue-management/IssueRouteGuard";

export default function DepartmentIssuesPage() {
  return (
    <IssueRouteGuard anyPermissions={["ISSUES:READ"]} fallbackHref="/profile">
      <IssueListView queueView="department" />
    </IssueRouteGuard>
  );
}
