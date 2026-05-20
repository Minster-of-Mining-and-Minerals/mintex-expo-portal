/** Socket.IO server URL (defaults to port 5000 on same host as API). */
export function getSocketUrl(): string {
  if (process.env.NEXT_PUBLIC_SOCKET_URL) {
    return process.env.NEXT_PUBLIC_SOCKET_URL;
  }

  const apiBase = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:4000/api";
  try {
    const url = new URL(apiBase);
    const port = process.env.NEXT_PUBLIC_SOCKET_PORT || "5000";
    return `${url.protocol}//${url.hostname}:${port}`;
  } catch {
    return "http://localhost:5000";
  }
}
