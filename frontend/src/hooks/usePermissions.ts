// hooks/usePermissions.ts
import { useSession } from "next-auth/react";
import { useSelector } from "react-redux";
import { RootState } from "@/redux/store";
import {
  PermissionKey,
  hasPermission,
  normalizeToPermissionKeys,
} from "@/lib/permissions";
import { useGetMyPermissionsQuery } from "@/redux/api/authApi";

export function usePermissions() {
  const { status } = useSession();
  const reduxPermissions = useSelector(
    (state: RootState) => state.auth.permissions
  );
  const { data: generatedPermissions, isLoading: isPermissionsLoading } =
    useGetMyPermissionsQuery(undefined, {
      skip: status !== "authenticated",
    });

  const sourcePerms =
    generatedPermissions?.data?.permissions &&
    generatedPermissions.data.permissions.length > 0
      ? generatedPermissions.data.permissions
      : reduxPermissions || [];

  const userPermissions = normalizeToPermissionKeys(
    sourcePerms as unknown as (PermissionKey | { resource?: string; action?: string })[]
  );

  const checkPermission = (required: {
    anyPermissions?: PermissionKey[];
    allPermissions?: PermissionKey[];
    onlyPermissions?: PermissionKey[];
  }) => {
    return hasPermission(userPermissions, required);
  };

  const can = (permission: PermissionKey) => {
    return userPermissions.includes(permission);
  };

  const canAny = (permissions: PermissionKey[]) => {
    return permissions.some((p) => userPermissions.includes(p));
  };

  const canAll = (permissions: PermissionKey[]) => {
    return permissions.every((p) => userPermissions.includes(p));
  };

  return {
    permissions: userPermissions,
    isLoading: status === "loading" || isPermissionsLoading,
    check: checkPermission,
    can,
    canAny,
    canAll,
  };
}
