"use client";

import { useEffect } from "react";
import { useRouter } from "@/i18n/navigation";
import { usePermissions } from "@/hooks/usePermissions";
import { useGetProfileQuery } from "@/redux/api/userApi";
import { getDefaultIssuesListPath } from "./utils/issueListScope";

export function IssuesIndexRedirect() {
  const router = useRouter();
  const { permissions } = usePermissions();
  const { data: profile } = useGetProfileQuery();

  useEffect(() => {
    router.replace(
      getDefaultIssuesListPath(permissions, profile?.department_id)
    );
  }, [router, permissions, profile?.department_id]);

  return (
    <p className="text-sm text-muted-foreground">Redirecting to complaints…</p>
  );
}
