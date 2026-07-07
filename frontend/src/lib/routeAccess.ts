import { PermissionKey, hasPermission } from "@/lib/permissions";

type RequiredAccess = {
  anyPermissions?: PermissionKey[];
  allPermissions?: PermissionKey[];
  onlyPermissions?: PermissionKey[];
};

/**
 * Path as used by next-intl `usePathname()` (no locale prefix), e.g. `/dashboard`.
 */
export function normalizeAppPathname(pathname: string): string {
  let p = pathname.split("?")[0] || "/";
  if (!p.startsWith("/")) p = `/${p}`;
  if (p.length > 1 && p.endsWith("/")) p = p.slice(0, -1);
  return p || "/";
}

export function isProfileRoute(pathname: string): boolean {
  const p = normalizeAppPathname(pathname);
  return p === "/profile" || p.startsWith("/profile/");
}

/**
 * Longest-prefix wins: first matching rule applies.
 * Order matters (e.g. `/users/roles` before `/users/list`).
 */
const ROUTE_RULES: Array<{ prefix: string; required: RequiredAccess }> = [
  { prefix: "/dashboard", required: { anyPermissions: ["DASHBOARD:VIEW"] } },
  { prefix: "/structures", required: { anyPermissions: ["STRUCTURES:READ"] } },
  { prefix: "/events", required: { anyPermissions: ["EVENTS:READ"] } },
  { prefix: "/complaints/create", required: { allPermissions: ["ISSUES:CREATE"] } },
  { prefix: "/complaints/all", required: { allPermissions: ["ISSUES:READ_ALL"] } },
  { prefix: "/complaints/department", required: { anyPermissions: ["ISSUES:READ"] } },
  { prefix: "/complaints/tasks", required: { anyPermissions: ["ISSUES:READ"] } },
  { prefix: "/complaints/mine", required: { anyPermissions: ["ISSUES:READ"] } },
  {
    prefix: "/complaints/group/create",
    required: {
      anyPermissions: ["GROUP_COMPLAINT:CREATE", "GROUP_COMPLAINT:ACCESS"],
    },
  },
  {
    prefix: "/complaints/group",
    required: { allPermissions: ["GROUP_COMPLAINT:ACCESS"] },
  },
  { prefix: "/complaints", required: { anyPermissions: ["ISSUES:READ", "ISSUES:READ_ALL"] } },
  {
    prefix: "/settings/complaint-priorities",
    required: { anyPermissions: ["ISSUE_PRIORITIES:READ"] },
  },
  {
    prefix: "/settings/complaint-categories",
    required: { anyPermissions: ["ISSUE_CATEGORIES:READ"] },
  },
  {
    prefix: "/settings/complaint-reporting-guidelines",
    required: { anyPermissions: ["ISSUE_REPORTING_GUIDELINES:READ"] },
  },
  { prefix: "/settings/branding", required: { anyPermissions: ["SYSTEM_BRANDING:READ", "SYSTEM_BRANDING:UPDATE"] } },
  {
    prefix: "/settings/notifications",
    required: { anyPermissions: ["NOTIFICATION_SETTINGS:READ", "NOTIFICATION_SETTINGS:UPDATE"] },
  },
  {
    prefix: "/settings/portal",
    required: { anyPermissions: ["PORTAL_SETTINGS:READ", "PORTAL_SETTINGS:UPDATE"] },
  },
  {
    prefix: "/settings/attendance-permission-categories",
    required: { anyPermissions: ["ATTENDANCE_PERMISSION_CATEGORY:READ"] },
  },
  { prefix: "/users/roles", required: { allPermissions: ["ROLES:READ"] } },
  { prefix: "/users/permission-groups", required: { allPermissions: ["PERMISSION_GROUPS:READ"] } },
  { prefix: "/users/apk-roles", required: { allPermissions: ["MOBILE_APK_ROLES:READ"] } },
  { prefix: "/users/permissions", required: { allPermissions: ["PERMISSIONS:READ"] } },
  { prefix: "/users/list", required: { allPermissions: ["USERS:READ"] } },
];

/**
 * Whether the user may open this private-app path.
 * - `/profile` is always allowed for authenticated users.
 * - Known routes require the same rules as `navigation.config` / sidebar.
 * - Unlisted paths: denied when the user has no permissions (profile-only users);
 *   allowed otherwise so new pages stay usable until explicitly gated.
 */
export function canAccessPrivateRoute(
  pathname: string,
  userPermissions: readonly string[],
): boolean {
  const p = normalizeAppPathname(pathname);
  if (isProfileRoute(p)) return true;

  for (const { prefix, required } of ROUTE_RULES) {
    if (p === prefix || p.startsWith(`${prefix}/`)) {
      return hasPermission(userPermissions as PermissionKey[], required);
    }
  }

  if (!userPermissions.length) return false;
  return true;
}

export function getDefaultHomePath(userPermissions: readonly string[]): "/dashboard" | "/profile" {
  return canAccessPrivateRoute("/dashboard", userPermissions) ? "/dashboard" : "/profile";
}
