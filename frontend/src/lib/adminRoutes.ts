/** Every admin page lives under this prefix, e.g. `/admin/dashboard` (locale is added by next-intl). */
export const ADMIN_BASE = "/admin";

/** `/users/roles` → `/admin/users/roles` */
export const adminPath = (path: string) => `${ADMIN_BASE}${path.startsWith("/") ? path : `/${path}`}`;

export const ADMIN_LOGIN = adminPath("/login");
export const ADMIN_HOME = ADMIN_BASE; // redirects to the dashboard, or the profile for people without it

/** Admin sign-in pages: open to everyone. */
export const ADMIN_AUTH_PAGES = [adminPath("/login"), adminPath("/forgot-password"), adminPath("/change-password")];

/**
 * Admin addresses before the `/admin` prefix existed. Old links and bookmarks are
 * redirected to `/admin/...` (none of these clash with public pages).
 */
export const LEGACY_ADMIN_PREFIXES = [
  "/dashboard",
  "/event-management",
  "/events",
  "/profile",
  "/registrations",
  "/schedules",
  "/settings",
  "/sponsorship",
  "/users",
  "/website",
  "/attendance",
  "/login",
  "/forgot-password",
  "/change-password",
];

/** Only same-site admin paths are accepted as a return address after login. */
export function safeAdminCallback(callbackUrl: string | null | undefined): string {
  if (!callbackUrl || !callbackUrl.startsWith(`${ADMIN_BASE}/`) || callbackUrl.startsWith("//")) return ADMIN_HOME;
  if (ADMIN_AUTH_PAGES.some((p) => callbackUrl === p || callbackUrl.startsWith(`${p}?`))) return ADMIN_HOME;
  return callbackUrl;
}
