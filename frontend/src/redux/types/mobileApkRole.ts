export type MobileApkRoleCode = "admin" | "event_manager" | "agent";

export interface MobileApkRole {
  code: MobileApkRoleCode;
  display_name: string;
  description?: string | null;
  sort_order: number;
  member_count?: number;
  permissions?: Array<{
    permission_id: string;
    resource: string;
    action: string;
    is_active?: boolean;
  }>;
  users?: import("./user").User[];
}

export const MOBILE_APK_ROLE_LABELS: Record<MobileApkRoleCode, string> = {
  admin: "Admin",
  event_manager: "Event Manager",
  agent: "Agent",
};

export function formatMobileApkRole(code?: string | null): string {
  if (!code) return "Unassigned";
  return MOBILE_APK_ROLE_LABELS[code as MobileApkRoleCode] ?? code;
}
