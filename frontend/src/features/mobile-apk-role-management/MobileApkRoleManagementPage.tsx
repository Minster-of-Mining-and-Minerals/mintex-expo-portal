"use client";

import { CircleAlert } from "lucide-react";
import { useGetMobileApkRolesQuery } from "@/redux/api/mobileApkRoleApi";
import { MobileApkRoleList } from "./MobileApkRoleTables";
import { useRouter } from "@/i18n/navigation";

export function MobileApkRoleManagementPage() {
  const router = useRouter();
  const { data: roles = [], isLoading: rolesLoading } = useGetMobileApkRolesQuery();

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
          <CircleAlert className="h-7 w-7 text-primary" />
          Mobile APK Role Management
        </h1>
        <p className="text-muted-foreground mt-1 text-sm max-w-3xl">
          Manage static mobile APK roles. Open a role to configure permissions and
          assign users.
        </p>
      </div>

      <MobileApkRoleList
        roles={roles}
        isLoading={rolesLoading}
        onViewRole={(code) => router.push(`/admin/users/apk-roles/${code}`)}
      />
    </div>
  );
}
