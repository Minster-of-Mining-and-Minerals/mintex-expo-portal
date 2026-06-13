/**
 * Base URL for server-side API calls (NextAuth, RSC, server actions).
 *
 * In Docker, the browser uses NEXT_PUBLIC_BASE_URL (public nginx/domain),
 * but the frontend container must reach the backend on the internal network.
 */
export function getServerApiBaseUrl(): string {
  const internal = process.env.INTERNAL_API_URL?.replace(/\/$/, "");
  if (internal) return internal;

  const publicBase = process.env.NEXT_PUBLIC_BASE_URL?.replace(/\/$/, "");
  if (publicBase) return publicBase;

  return "http://localhost:4000/api";
}
