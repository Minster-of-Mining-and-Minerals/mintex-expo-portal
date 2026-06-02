/** User-facing labels for backend permission resource keys (UI only). */
const PERMISSION_RESOURCE_LABELS: Record<string, string> = {
  issues: "Complaints",
  issue_priorities: "Complaint priorities",
  issue_categories: "Complaint categories",
  issue_reporting_guidelines: "Complaint reporting guidelines",
  group_complaint: "Group complaints",
  mobile_apk_roles: "Mobile APK roles",
};

export function formatPermissionResourceLabel(resource: string): string {
  return (
    PERMISSION_RESOURCE_LABELS[resource] ??
    resource.replace(/_/g, " ")
  );
}
