"use client";

import { Link, useRouter } from "@/i18n/navigation";
import { ArrowLeft } from "lucide-react";
import { PermissionGuard } from "@/utils/PermissionGuard";
import { IssueCreationForm } from "./IssueCreationForm";
import { usePermissions } from "@/hooks/usePermissions";
import { useGetProfileQuery } from "@/redux/api/userApi";
import { getDefaultIssuesListPath } from "./utils/issueListScope";

export default function IssueCreationPage() {
  const router = useRouter();
  const { permissions } = usePermissions();
  const { data: profile } = useGetProfileQuery();
  const issuesListHref = getDefaultIssuesListPath(
    permissions,
    profile?.department_id
  );

  return (
    <PermissionGuard
      requireAll={["ISSUES:CREATE"]}
      fallback={
        <div className="p-6">
          <Link
            href={issuesListHref}
            className="text-sm text-[#094C81] flex items-center gap-1 mb-4"
          >
            <ArrowLeft className="h-4 w-4" /> Back to complaints
          </Link>
          <p className="text-muted-foreground">
            You do not have permission to raise complaints.
          </p>
        </div>
      }
    >
      <div className="p-6">
        <nav className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
          <Link
            href={issuesListHref}
            className="hover:text-[#094C81] transition-colors"
          >
            Complaints
          </Link>
          <span>/</span>
          <span className="font-medium text-foreground">Raise new complaint</span>
        </nav>

        <div className="w-full p-6 bg-white rounded-2xl border border-gray-200 mb-6">
          <h2 className="text-xl font-bold text-[#094C81]">Raise new complaint</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Capture customer details, category, reason, and supporting attachments.
            Your submission is recorded automatically for audit.
          </p>
        </div>

        <IssueCreationForm
          showGuidelines
          onSuccess={() => router.push(issuesListHref)}
          onCancel={() => router.push(issuesListHref)}
        />
      </div>
    </PermissionGuard>
  );
}
