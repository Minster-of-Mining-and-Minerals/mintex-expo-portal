/**
 * App routes that do not require login (pathname without locale prefix).
 * Used by Next.js middleware — keep in sync with `app/[locale]/(public)/`.
 */
export const PUBLIC_EXACT_ROUTES = new Set([
  "/",
  "/login",
  "/forgot-password",
  "/change-password",
  "/track-complaint",
  "/browse-events",
]);

/** Prefixes for dynamic public pages, e.g. `/event-card/:token`. */
export const PUBLIC_ROUTE_PREFIXES = ["/event-card"] as const;

export function normalizePathWithoutLocale(pathname: string): string {
  let p = pathname.split("?")[0] || "/";
  if (!p.startsWith("/")) p = `/${p}`;
  if (p.length > 1 && p.endsWith("/")) p = p.slice(0, -1);
  return p || "/";
}

export function isPublicAppRoute(pathnameWithoutLocale: string): boolean {
  const p = normalizePathWithoutLocale(pathnameWithoutLocale);
  if (PUBLIC_EXACT_ROUTES.has(p)) return true;
  return PUBLIC_ROUTE_PREFIXES.some(
    (prefix) => p === prefix || p.startsWith(`${prefix}/`),
  );
}
