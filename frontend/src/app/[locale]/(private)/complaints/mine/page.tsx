"use client";

import { useEffect } from "react";
import { useRouter } from "@/i18n/navigation";
import { IssueListView } from "@/features/issue-management/IssueListView";
import { IssueRouteGuard } from "@/features/issue-management/IssueRouteGuard";
import { usePermissions } from "@/hooks/usePermissions";
import { userIsIssueTasksPrimaryUser } from "@/features/issue-management/utils/issueListScope";

export default function MyIssuesPage() {
  const router = useRouter();
  const { permissions } = usePermissions();

  useEffect(() => {
    if (userIsIssueTasksPrimaryUser(permissions)) {
      router.replace("/complaints/tasks");
    }
  }, [router, permissions]);

  if (userIsIssueTasksPrimaryUser(permissions)) {
    return (
      <p className="text-sm text-muted-foreground p-6">Redirecting to my tasks…</p>
    );
  }

  return (
    <IssueRouteGuard anyPermissions={["ISSUES:READ"]} fallbackHref="/profile">
      <IssueListView queueView="mine" />
    </IssueRouteGuard>
  );
}
