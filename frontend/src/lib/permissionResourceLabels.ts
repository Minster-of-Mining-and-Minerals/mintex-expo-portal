/** User-facing labels for backend permission resource keys (UI only). */
const PERMISSION_RESOURCE_LABELS: Record<string, string> = {
  dashboard: "Overview & Dashboard",
  events: "Events",
  event_schedules: "Schedules",
  event_attendance: "Attendance",
  event_participants: "Event Participants",
  check_in: "Check-in Management",
  registration_forms: "Dynamic Form Builder / Registration Forms",
  registration_cards: "Registration Cards",
  registrations: "Submitted Registrations",
  users: "Users",
  roles: "Roles",
  permissions: "Permissions",
  permission_groups: "Permission Groups",
  mobile_apk_roles: "Mobile APK Roles",
  portal_settings: "Portal Settings",
  system_branding: "System Branding",
  notification_settings: "Notification Settings",
  session_closure: "Session Closures",
  structures: "Structures",
};

export function formatPermissionResourceLabel(resource: string): string {
  return (
    PERMISSION_RESOURCE_LABELS[resource] ??
    resource.replace(/_/g, " ")
  );
}
