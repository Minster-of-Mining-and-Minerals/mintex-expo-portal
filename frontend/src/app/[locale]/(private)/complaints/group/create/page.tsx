"use client";

import { IssueRouteGuard } from "@/features/issue-management/IssueRouteGuard";
import { GroupComplaintCreatePage } from "@/features/issue-management/GroupComplaintCreatePage";

export default function GroupComplaintCreateRoutePage() {
  return (
    <IssueRouteGuard
      anyPermissions={["GROUP_COMPLAINT:CREATE", "GROUP_COMPLAINT:ACCESS"]}
    >
      <GroupComplaintCreatePage />
    </IssueRouteGuard>
  );
}
