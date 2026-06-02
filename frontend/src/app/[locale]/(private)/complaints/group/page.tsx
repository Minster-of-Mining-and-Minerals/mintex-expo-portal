"use client";

import { IssueRouteGuard } from "@/features/issue-management/IssueRouteGuard";
import { GroupComplaintPage } from "@/features/issue-management/GroupComplaintPage";

export default function GroupComplaintsPage() {
  return (
    <IssueRouteGuard allPermissions={["GROUP_COMPLAINT:ACCESS"]}>
      <GroupComplaintPage />
    </IssueRouteGuard>
  );
}
