"use client";

import { useMemo, useState } from "react";
import { CircleAlert, Smartphone, Users } from "lucide-react";
import type { ActionButton } from "@/types/tableLayout";
import { usePaginatedTable } from "@/hooks/usePaginatedTable";
import {
  useGetMobileApkRolesQuery,
  useGetMobileApkRoleUsersQuery,
} from "@/redux/api/mobileApkRoleApi";
import type { MobileApkRoleCode } from "@/redux/types/mobileApkRole";
import type { User } from "@/redux/types/user";
import {
  MobileApkRoleList,
  MobileApkRoleUsersTable,
  APK_ROLE_FILTER_ALL,
} from "./MobileApkRoleTables";
import { AssignMobileApkRoleModal } from "./AssignMobileApkRoleModal";
import { usePermissions } from "@/hooks/usePermissions";

type ViewTab = "roles" | "users";

export function MobileApkRoleManagementPage() {
  const { can } = usePermissions();
  const canAssign = can("MOBILE_APK_ROLES:ASSIGN");

  const [activeTab, setActiveTab] = useState<ViewTab>("roles");
  const [roleFilter, setRoleFilter] = useState(APK_ROLE_FILTER_ALL);
  const [statusFilter, setStatusFilter] = useState(APK_ROLE_FILTER_ALL);
  const [assignUser, setAssignUser] = useState<User | null>(null);
  const [assignDefaultRole, setAssignDefaultRole] = useState<
    MobileApkRoleCode | undefined
  >();

  const filterKey = `${roleFilter}|${statusFilter}|${activeTab}`;
  const { pageIndex, pageSize, handlePagination, searchQuery } =
    usePaginatedTable([filterKey]);

  const { data: roles = [], isLoading: rolesLoading } = useGetMobileApkRolesQuery();

  const apkRoleParam =
    roleFilter !== APK_ROLE_FILTER_ALL
      ? (roleFilter as MobileApkRoleCode | "unassigned")
      : undefined;

  const isActiveParam =
    statusFilter === "active"
      ? true
      : statusFilter === "inactive"
        ? false
        : undefined;

  const { data: usersResponse, isLoading: usersLoading } =
    useGetMobileApkRoleUsersQuery(
      {
        page: pageIndex + 1,
        limit: pageSize,
        search: searchQuery || undefined,
        apk_role: apkRoleParam,
        is_active: isActiveParam,
      },
      { skip: activeTab !== "users" }
    );

  const users = usersResponse?.data ?? [];
  const totalPages = usersResponse?.meta?.totalPages ?? 1;

  const sideActions: ActionButton[] = useMemo(
    () => [
      {
        label: "Mobile APK Roles",
        icon: <Smartphone className="h-4 w-4" />,
        variant: activeTab === "roles" ? "default" : "outline",
        onClick: () => setActiveTab("roles"),
      },
      {
        label: "Users",
        icon: <Users className="h-4 w-4" />,
        variant: activeTab === "users" ? "default" : "outline",
        onClick: () => setActiveTab("users"),
      },
    ],
    [activeTab]
  );

  const openAssign = (user: User, defaultRole?: MobileApkRoleCode) => {
    setAssignUser(user);
    setAssignDefaultRole(defaultRole);
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
          <CircleAlert className="h-7 w-7 text-[#094C81]" />
          Mobile APK Role Management
        </h1>
        <p className="text-muted-foreground mt-1 text-sm max-w-3xl">
          Assign static mobile APK roles to users. Each user can belong to only
          one role: admin, event manager, or agent.
        </p>
      </div>

      {activeTab === "roles" && (
        <MobileApkRoleList
          roles={roles}
          isLoading={rolesLoading}
          sideActions={sideActions}
          onViewMembers={(code) => {
            setRoleFilter(code);
            setActiveTab("users");
          }}
        />
      )}

      {activeTab === "users" && (
        <MobileApkRoleUsersTable
          users={users}
          totalPages={totalPages}
          pageIndex={pageIndex}
          pageSize={pageSize}
          isLoading={usersLoading}
          sideActions={sideActions}
          roleFilter={roleFilter}
          onRoleFilterChange={setRoleFilter}
          statusFilter={statusFilter}
          onStatusFilterChange={setStatusFilter}
          onPagination={handlePagination}
          onAssignRole={(user) => openAssign(user)}
          canAssign={canAssign}
        />
      )}

      {activeTab === "roles" && (
        <div className="flex justify-end">
          <button
            type="button"
            className="text-sm text-[#094C81] hover:underline"
            onClick={() => setActiveTab("users")}
          >
            Go to user assignment →
          </button>
        </div>
      )}

      <AssignMobileApkRoleModal
        isOpen={Boolean(assignUser)}
        onClose={() => {
          setAssignUser(null);
          setAssignDefaultRole(undefined);
        }}
        user={assignUser}
        defaultRole={assignDefaultRole}
      />
    </div>
  );
}
