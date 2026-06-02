"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, Smartphone } from "lucide-react";
import { Link, useRouter } from "@/i18n/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  useGetMobileApkRoleByCodeQuery,
  useUpdateMobileApkRolePermissionsMutation,
} from "@/redux/api/mobileApkRoleApi";
import { useGetPermissionsQuery } from "@/redux/api/permissionApi";
import { LIST_ALL_PARAMS } from "@/redux/utils/paginatedResponse";
import type {
  Permission,
  PermissionMatrix,
  ResourceGroup,
} from "@/features/template/types/role";
import { PermissionMatrix as PermissionMatrixComponent } from "@/features/template/component/permissionGroupList/PermissionMatrix";
import { MobileApkRoleUserManagement } from "./MobileApkRoleUserManagement";
import type { MobileApkRoleCode } from "@/redux/types/mobileApkRole";
import { usePermissions } from "@/hooks/usePermissions";

interface MobileApkRoleDetailPageProps {
  roleCode: MobileApkRoleCode;
}

export function MobileApkRoleDetailPage({ roleCode }: MobileApkRoleDetailPageProps) {
  const router = useRouter();
  const { can } = usePermissions();
  const canAssign = can("MOBILE_APK_ROLES:ASSIGN");

  const [expandedResource, setExpandedResource] = useState<string | null>(null);
  const [permissionMatrix, setPermissionMatrix] = useState<PermissionMatrix>({});

  const {
    data: role,
    isLoading: loadingRole,
    isError,
    refetch,
  } = useGetMobileApkRoleByCodeQuery(roleCode);

  const { data: permissionsResponse, isLoading: loadingPermissions } =
    useGetPermissionsQuery(LIST_ALL_PARAMS);

  const [updatePermissions, { isLoading: isSaving }] =
    useUpdateMobileApkRolePermissionsMutation();

  const resourceGroups = useMemo((): ResourceGroup[] => {
    const permissions = permissionsResponse?.data ?? [];
    if (!permissions.length) return [];

    const activePermissions = permissions.filter(
      (p: Permission) => p.is_active === true
    );

    const grouped = activePermissions.reduce(
      (acc: { [key: string]: Permission[] }, permission) => {
        if (!acc[permission.resource]) acc[permission.resource] = [];
        acc[permission.resource].push(permission);
        return acc;
      },
      {}
    );

    return Object.entries(grouped).map(([resource, perms]) => ({
      resource,
      icon: <div />,
      permissions: perms as Permission[],
      selected: false,
    }));
  }, [permissionsResponse]);

  useEffect(() => {
    if (resourceGroups.length === 0) return;

    const matrix: PermissionMatrix = {};
    resourceGroups.forEach((group) => {
      matrix[group.resource] = {};
      group.permissions.forEach((permission) => {
        matrix[group.resource][permission.action] = false;
      });
    });

    if (role?.permissions?.length) {
      role.permissions.forEach((p) => {
        if (matrix[p.resource]) {
          matrix[p.resource][p.action] = true;
        }
      });
    }

    setPermissionMatrix(matrix);
  }, [resourceGroups, role]);

  const toggleResource = useCallback((resource: string) => {
    setExpandedResource((prev) => (prev === resource ? null : resource));
  }, []);

  const togglePermission = useCallback((resource: string, action: string) => {
    setPermissionMatrix((prev) => ({
      ...prev,
      [resource]: {
        ...prev[resource],
        [action]: !prev[resource]?.[action],
      },
    }));
  }, []);

  const selectAllInResource = useCallback((resource: string, select: boolean) => {
    setPermissionMatrix((prev) => ({
      ...prev,
      [resource]: Object.keys(prev[resource] || {}).reduce(
        (acc, action) => {
          acc[action] = select;
          return acc;
        },
        {} as { [key: string]: boolean }
      ),
    }));
  }, []);

  const getSelectedPermissions = useCallback((): string[] => {
    const selected: string[] = [];
    Object.entries(permissionMatrix).forEach(([resource, actions]) => {
      Object.entries(actions).forEach(([action, isSelected]) => {
        if (isSelected) {
          const permission = resourceGroups
            .find((g) => g.resource === resource)
            ?.permissions.find((p) => p.action === action);
          if (permission) selected.push(permission.permission_id);
        }
      });
    });
    return selected;
  }, [permissionMatrix, resourceGroups]);

  const getResourceSelectionStatus = useCallback(
    (resource: string) => {
      const actions = permissionMatrix[resource] || {};
      const actionsList = Object.values(actions);
      if (actionsList.length === 0) return "none";
      if (actionsList.every((val) => val)) return "all";
      if (actionsList.some((val) => val)) return "some";
      return "none";
    },
    [permissionMatrix]
  );

  const getSelectionStatusText = useCallback((status: string) => {
    switch (status) {
      case "all":
        return "All Selected";
      case "some":
        return "Partial";
      default:
        return "None";
    }
  }, []);

  const getSelectionStatusClass = useCallback((status: string) => {
    switch (status) {
      case "all":
        return "bg-green-100 text-green-800 border-green-200";
      case "some":
        return "bg-yellow-100 text-yellow-800 border-yellow-200";
      default:
        return "bg-gray-100 text-gray-600 border-gray-200";
    }
  }, []);

  const handleSavePermissions = async () => {
    if (!canAssign) return;
    try {
      await updatePermissions({
        code: roleCode,
        permission_ids: getSelectedPermissions(),
      }).unwrap();
      toast.success("Mobile APK role permissions updated");
    } catch (e: unknown) {
      toast.error(
        (e as { data?: { message?: string } })?.data?.message ||
          "Failed to update permissions"
      );
    }
  };

  if (loadingRole) {
    return <p className="text-sm text-muted-foreground p-6">Loading role…</p>;
  }

  if (isError || !role) {
    return (
      <div className="p-6 space-y-4">
        <p className="text-sm text-destructive">Mobile APK role not found.</p>
        <Button variant="outline" onClick={() => refetch()}>
          Retry
        </Button>
      </div>
    );
  }

  return (
    <div className="w-full bg-white rounded-lg border shadow-sm">
      <div className="flex items-center justify-between p-6 border-b bg-gradient-to-r from-golden-soft/10 to-golden-soft/20">
        <div className="flex items-center gap-4">
          <Link
            href="/users/apk-roles"
            className="text-muted-foreground hover:text-[#094C81]"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <div className="p-2 bg-golden-soft/30 rounded-lg">
            <Smartphone className="h-6 w-6 text-golden-dark" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-2xl font-bold text-gray-900">
                {role.display_name}
              </h2>
              <Badge variant="outline" className="font-mono text-xs">
                {role.code}
              </Badge>
            </div>
            <p className="text-sm text-gray-600 mt-1">
              {role.description || "Static mobile APK role"}
            </p>
          </div>
        </div>
        <Badge variant="secondary">{role.member_count ?? 0} member(s)</Badge>
      </div>

      <div className="p-6 space-y-6">
        <PermissionMatrixComponent
          loadingPermissions={loadingPermissions}
          resourceGroups={resourceGroups}
          expandedResource={expandedResource}
          permissionMatrix={permissionMatrix}
          toggleResource={toggleResource}
          togglePermission={togglePermission}
          selectAllInResource={selectAllInResource}
          getResourceSelectionStatus={getResourceSelectionStatus}
          getSelectionStatusText={getSelectionStatusText}
          getSelectionStatusClass={getSelectionStatusClass}
          getSelectedPermissionsCount={() => getSelectedPermissions().length}
          getTotalPermissionsCount={() =>
            resourceGroups.reduce((acc, g) => acc + g.permissions.length, 0)
          }
        />

        {canAssign && (
          <div className="flex justify-end gap-3 border-t pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push("/users/apk-roles")}
              disabled={isSaving}
            >
              Back to roles
            </Button>
            <Button
              type="button"
              onClick={handleSavePermissions}
              disabled={isSaving}
              className="bg-[#094C81] hover:bg-[#073954]"
            >
              {isSaving ? "Saving…" : "Save permissions"}
            </Button>
          </div>
        )}

        <MobileApkRoleUserManagement
          roleCode={roleCode}
          users={role.users ?? []}
          isLoading={loadingRole}
          canAssign={canAssign}
        />
      </div>
    </div>
  );
}
