"use client";

import { use } from "react";
import { IssueRouteGuard } from "@/features/issue-management/IssueRouteGuard";
import { GroupComplaintDetail } from "@/features/issue-management/GroupComplaintDetail";

export default function GroupComplaintDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  return (
    <IssueRouteGuard allPermissions={["GROUP_COMPLAINT:ACCESS"]}>
      <GroupComplaintDetail issueId={id} />
    </IssueRouteGuard>
  );
}
