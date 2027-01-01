import type { Dispatch, UnknownAction } from "@reduxjs/toolkit";
import { clearUserProfile } from "@/redux/slices/authSlice";
import { performLogout } from "@/utils/logout";
import { isPublicPathname } from "@/lib/publicRoutes";

const STARTUP_AUTH_PATHS = ["/auth/me", "/auth/permissions"] as const;

const INVALID_TOKEN_MESSAGE = "Invalid or expired token";

let isHandlingStartupAuthFailure = false;

function resolveRequestPath(args: string | { url: string }): string {
  const url = typeof args === "string" ? args : args.url;
  return url.split("?")[0] ?? url;
}

export function isStartupAuthEndpoint(args: string | { url: string }): boolean {
  const path = resolveRequestPath(args);
  return STARTUP_AUTH_PATHS.some(
    (endpoint) => path === endpoint || path.endsWith(endpoint)
  );
}

function isInvalidTokenPayload(data: unknown): boolean {
  if (!data || typeof data !== "object") return false;
  const payload = data as { success?: boolean; message?: string };
  return (
    payload.success === false && payload.message === INVALID_TOKEN_MESSAGE
  );
}

function isUnauthorizedStatus(status: unknown): boolean {
  return status === 401 || status === 403;
}

/** Detect auth failure on startup `/auth/me` or `/auth/permissions` responses. */
export function isStartupAuthFailure(result: {
  data?: unknown;
  error?: { status?: unknown; data?: unknown };
}): boolean {
  if (result.error) {
    if (isUnauthorizedStatus(result.error.status)) return true;
    if (isInvalidTokenPayload(result.error.data)) return true;
  }

  if (result.data && isInvalidTokenPayload(result.data)) {
    return true;
  }

  return false;
}

/**
 * Clears auth storage, Redux auth state, RTK Query cache, and redirects to login.
 * Only call after confirming the failed request was a startup auth endpoint.
 * On public pages, stale auth is cleared silently so invitation links stay accessible.
 */
export async function handleStartupAuthFailure(
  dispatch: Dispatch<UnknownAction>,
  resetApiState: () => void
): Promise<void> {
  if (isHandlingStartupAuthFailure) return;
  isHandlingStartupAuthFailure = true;

  try {
    dispatch(clearUserProfile());
    resetApiState();

    if (typeof window !== "undefined") {
      localStorage.removeItem("authToken");
      localStorage.removeItem("user");
    }

    if (typeof window !== "undefined" && isPublicPathname(window.location.pathname)) {
      return;
    }

    await performLogout("/admin/login");
  } finally {
    isHandlingStartupAuthFailure = false;
  }
}
