/** Resolve public URLs from environment (nginx or direct-port deployment). */
const DEFAULT_DOMAIN = "goldenmonday.addisland.gov.et";
const DEFAULT_IP = "10.32.141.22";

function getPublicOrigin(): string {
  if (process.env.NEXT_PUBLIC_SOCKET_URL) {
    return process.env.NEXT_PUBLIC_SOCKET_URL.replace(/\/+$/, "");
  }
  if (process.env.NEXT_PUBLIC_FILE_URL) {
    return process.env.NEXT_PUBLIC_FILE_URL.replace(/\/+$/, "");
  }
  if (process.env.NEXT_PUBLIC_BASE_URL) {
    try {
      const url = new URL(process.env.NEXT_PUBLIC_BASE_URL);
      return `${url.protocol}//${url.host}`;
    } catch {
      /* fall through */
    }
  }
  return `http://${DEFAULT_DOMAIN}`;
}

/** Socket.IO server URL — same origin as app when behind Nginx (/socket.io/). */
export function getSocketUrl(): string {
  if (process.env.NEXT_PUBLIC_SOCKET_URL) {
    return process.env.NEXT_PUBLIC_SOCKET_URL.replace(/\/+$/, "");
  }

  const deploymentMode = process.env.NEXT_PUBLIC_DEPLOYMENT_MODE || "nginx";
  const apiBase =
    process.env.NEXT_PUBLIC_BASE_URL || `http://${DEFAULT_DOMAIN}/api`;

  if (deploymentMode === "direct") {
    try {
      const url = new URL(apiBase);
      const port = process.env.NEXT_PUBLIC_SOCKET_PORT || "5000";
      return `${url.protocol}//${url.hostname}:${port}`;
    } catch {
      return `http://${DEFAULT_IP}:5000`;
    }
  }

  return getPublicOrigin();
}
