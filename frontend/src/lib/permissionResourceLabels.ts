/** User-facing labels for backend permission resource keys (UI only). */
const PERMISSION_RESOURCE_LABELS: Record<string, string> = {

  mobile_apk_roles: "Mobile APK roles",
};

export function formatPermissionResourceLabel(resource: string): string {
  return (
    PERMISSION_RESOURCE_LABELS[resource] ??
    resource.replace(/_/g, " ")
  );
}
