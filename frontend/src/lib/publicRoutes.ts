import { routing } from "@/i18n/routing";

/**
 * App routes that do not require login (pathname without locale prefix).
 * Used by Next.js middleware — keep in sync with `app/[locale]/(public)/`.
 */
export const PUBLIC_EXACT_ROUTES = new Set([
  "/",
  "/admin/login",
  "/admin/forgot-password",
  "/admin/change-password",

  "/browse-events",
  
  "/about",
  "/sponsor",
  "/gallery",
  "/help",
  "/contact",
  
  "/register",
  "/sponsor-registration",
  "/reserve",
  "/speakers",
  "/exhibitors",
  "/event",
  "/floor-plan",
  "/pass",
]);

/** Prefixes for dynamic public pages, e.g. `/event-card/:token`. */
export const PUBLIC_ROUTE_PREFIXES = ["/event-card", "/gallery", "/register", "/exhibitors", "/speakers", "/event", "/floor-plan", "/pass"] as const;

/** RTK Query endpoint names that must not send Authorization headers. */
export const PUBLIC_API_ENDPOINTS = new Set([
  "getParticipantByToken",
  "getPublicEventsCatalog",
  "getPublicEventOverview",
  "getPublicEventDays",
  "getPublicDailySchedule",
  "getPublicSpeakers",
  "getPublicSpeakerBySlug",
  "getPublicExhibitors",
  "getPublicExhibitorBySlug",
  "getPublicFloorPlan",
  "getDigitalPass",
  "getB2BCompanies",
  "getPersonalAgenda",
  "syncPersonalAgenda",

  "getPublicRegistrationCards",
  "getPublicRegistrationCardBySlug",
  "getPublicSponsorshipLevels",
  "getPublicSponsorshipLevelBySlug",
  "getPublicSponsors",
  "getPublicNewsAnnouncements",
  "getPublicPastEditions",
  "getPublicFaqs",
  "submitContactMessage",
  "subscribeNewsletter",
  "submitPublicRegistration",
  "uploadPublicRegistrationFile",
  "requestOTP",
  "verifyOTP",
  "resetPassword",
  "changePassword",
]);

export function normalizePathWithoutLocale(pathname: string): string {
  let p = pathname.split("?")[0] || "/";
  if (!p.startsWith("/")) p = `/${p}`;
  if (p.length > 1 && p.endsWith("/")) p = p.slice(0, -1);
  return p || "/";
}

/** Strip `/en` or `/am` from the start of a pathname (middleware + client). */
export function stripLocaleFromPathname(
  pathname: string,
  locales: readonly string[] = routing.locales,
): string {
  const normalized = normalizePathWithoutLocale(pathname);
  for (const locale of locales) {
    if (normalized === `/${locale}`) return "/";
    if (normalized.startsWith(`/${locale}/`)) {
      return normalizePathWithoutLocale(
        normalized.slice(`/${locale}`.length),
      );
    }
  }
  return normalized;
}

export function isPublicAppRoute(pathnameWithoutLocale: string): boolean {
  const p = normalizePathWithoutLocale(pathnameWithoutLocale);
  if (PUBLIC_EXACT_ROUTES.has(p)) return true;
  return PUBLIC_ROUTE_PREFIXES.some(
    (prefix) => p === prefix || p.startsWith(`${prefix}/`),
  );
}

/** True for public pages whether or not the pathname includes a locale prefix. */
export function isPublicPathname(pathname: string): boolean {
  return isPublicAppRoute(stripLocaleFromPathname(pathname));
}
