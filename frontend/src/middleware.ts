import { NextRequest, NextResponse } from "next/server";
import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";
import { isPublicPathname } from "./lib/publicRoutes";

const intlMiddleware = createMiddleware(routing);

const authRoutes = ["/login"];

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

export default function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  const intlResponse = intlMiddleware(req);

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

  const hasSessionToken = hasSessionCookie(req);
  const isPublicRoute = isPublicPathname(pathname);
  const isAuthRoute = authRoutes.includes(pathnameWithoutLocale);

  if (isAuthRoute && hasSessionToken) {
    return NextResponse.redirect(new URL(`/${locale}/profile`, req.url));
  }

  if (!isPublicRoute && !hasSessionToken) {
    const loginUrl = new URL(`/${locale}/login`, req.url);
    loginUrl.searchParams.set("callbackUrl", pathnameWithoutLocale);
    return NextResponse.redirect(loginUrl);
  }

  return intlResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|api/auth|.*\\..*).*)",
  ],
};
