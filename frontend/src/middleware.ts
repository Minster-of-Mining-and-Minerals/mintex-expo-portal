import { NextRequest, NextResponse } from "next/server";
import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";
import { isPublicPathname } from "./lib/publicRoutes";
import { ADMIN_BASE, ADMIN_HOME, ADMIN_LOGIN, LEGACY_ADMIN_PREFIXES } from "./lib/adminRoutes";

const intlMiddleware = createMiddleware(routing);

function hasSessionCookie(req: NextRequest): boolean {
  for (const cookie of req.cookies.getAll()) {
    if (
      cookie.name.startsWith("next-auth.session-token") ||
      cookie.name.startsWith("__Secure-next-auth.session-token") ||
      cookie.name.startsWith("authjs.session-token") ||
      cookie.name.startsWith("__Secure-authjs.session-token")
    ) {
      return true;
    }
  }
  return false;
}

const startsWithSegment = (path: string, prefix: string) =>
  path === prefix || path.startsWith(`${prefix}/`);

export default function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;

  const locale =
    routing.locales.find(
      (l) => pathname === `/${l}` || pathname.startsWith(`/${l}/`),
    ) ?? routing.defaultLocale;

  const pathnameWithoutLocale =
    pathname === `/${locale}`
      ? "/"
      : pathname.startsWith(`/${locale}/`)
        ? pathname.slice(`/${locale}`.length) || "/"
        : pathname;

  // 1. Old admin addresses (before the /admin prefix) → /admin/... (permanent)
  if (LEGACY_ADMIN_PREFIXES.some((prefix) => startsWithSegment(pathnameWithoutLocale, prefix))) {
    return NextResponse.redirect(new URL(`/${locale}${ADMIN_BASE}${pathnameWithoutLocale}${search}`, req.url), 308);
  }

  const hasSessionToken = hasSessionCookie(req);

  // 2. Signed in and opening the login page → admin home
  if (hasSessionToken && pathnameWithoutLocale === ADMIN_LOGIN) {
    return NextResponse.redirect(new URL(`/${locale}${ADMIN_HOME}`, req.url));
  }

  // 3. Signed out and not a public page (all of /admin except sign-in pages, and
  //    any other protected page) → 404, without revealing that the page exists.
  if (!hasSessionToken && !isPublicPathname(pathname)) {
    return NextResponse.rewrite(new URL(`/${locale}/__not-found`, req.url), { status: 404 });
  }

  return intlMiddleware(req);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|api/auth|.*\\..*).*)",
  ],
};
