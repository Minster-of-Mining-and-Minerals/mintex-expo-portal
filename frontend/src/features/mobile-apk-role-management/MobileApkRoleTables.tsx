"use client";

import { ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Eye, UserCog } from "lucide-react";
import { DataTable } from "@/features/template/component/tableList/DataTable";
import { TableLayout } from "@/features/template/component/tableList/TableLayout";
import type { FilterField, ActionButton } from "@/types/tableLayout";
import type { User } from "@/redux/types/user";
import { formatStatus } from "@/utils/statusFormatter";
import { UserNameCell } from "@/components/common/UserNameCell";
import { formatMobileApkRole } from "@/redux/types/mobileApkRole";
import { useRouter } from "@/i18n/navigation";
import type { MobileApkRole } from "@/redux/types/mobileApkRole";

interface MobileApkRoleListProps {
  roles: MobileApkRole[];
  isLoading?: boolean;
  onViewMembers: (code: string) => void;
  sideActions?: ActionButton[];
}

export function MobileApkRoleList({
  roles,
  isLoading,
  onViewMembers,
  sideActions,
}: MobileApkRoleListProps) {
  const columns: ColumnDef<MobileApkRole>[] = [
    {
      accessorKey: "display_name",
      header: "Mobile APK Role",
      cell: ({ row }) => (
        <span className="font-medium text-[#094C81]">
          {row.original.display_name}
        </span>
      ),
    },
    {
      accessorKey: "code",
      header: "Role code",
      cell: ({ row }) => (
        <span className="font-mono text-xs text-muted-foreground">
          {row.original.code}
        </span>
      ),
    },
    {
      accessorKey: "description",
      header: "Description",
      cell: ({ row }) => row.original.description || "—",
    },
    {
      accessorKey: "member_count",
      header: "Members",
      cell: ({ row }) => (
        <Badge variant="secondary">{row.original.member_count ?? 0}</Badge>
      ),
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => (
        <Button
          variant="outline"
          size="sm"
          onClick={() => onViewMembers(row.original.code)}
        >
          View members
        </Button>
      ),
    },
  ];

  return (
    <TableLayout
      title="Mobile APK Roles"
      description="Static roles for mobile APK users. Roles cannot be created, edited, or deleted."
      sideActions={sideActions}
    >
      <DataTable
        columns={columns}
        data={roles}
        totalPageCount={1}
        handlePagination={() => {}}
        tablePageSize={roles.length || 3}
        currentIndex={0}
        isLoading={isLoading}
      />
    </TableLayout>
  );
}

const FILTER_ALL = "__all__";

export interface MobileApkRoleUsersTableProps {
  users: User[];
  totalPages: number;
  pageIndex: number;
  pageSize: number;
  isLoading?: boolean;
  sideActions?: ActionButton[];
  roleFilter: string;
  onRoleFilterChange: (value: string) => void;
  statusFilter: string;
  onStatusFilterChange: (value: string) => void;
  onPagination: (index: number, size: number) => void;
  onAssignRole: (user: User) => void;
  canAssign?: boolean;
}

export function MobileApkRoleUsersTable({
  users,
  totalPages,
  pageIndex,
  pageSize,
  isLoading,
  sideActions,
  roleFilter,
  onRoleFilterChange,
  statusFilter,
  onStatusFilterChange,
  onPagination,
  onAssignRole,
  canAssign = true,
}: MobileApkRoleUsersTableProps) {
  const router = useRouter();

  const columns: ColumnDef<User>[] = [
    {
      accessorKey: "full_name",
      header: "Full name",
      cell: ({ row }) => (
        <UserNameCell
          fullName={row.original.full_name}
          profileImage={row.original.profile_image}
        />
      ),
    },
    {
      accessorKey: "user_id",
      header: "User ID",
      cell: ({ row }) => (
        <span className="font-mono text-xs text-muted-foreground">
          {row.original.user_id}
        </span>
      ),
    },
    {
      id: "apk_role",
      header: "Current APK role",
      cell: ({ row }) => (
        <Badge variant={row.original.apk_role ? "default" : "outline"}>
          {formatMobileApkRole(row.original.apk_role)}
        </Badge>
      ),
    },
    {
      id: "department",
      header: "Department",
      cell: ({ row }) => row.original.department?.name ?? "—",
    },
    {
      accessorKey: "is_active",
      header: "Status",
      cell: ({ row }) => {
        const isActive = row.getValue("is_active") as boolean;
        return (
          <Badge className="text-white" status={isActive ? "active" : "inactive"}>
            {formatStatus(isActive ? "Active" : "Inactive")}
          </Badge>
        );
      },
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => router.push(`/users/list/${row.original.user_id}`)}
            title="View profile"
          >
            <Eye className="h-4 w-4" />
          </Button>
          {canAssign && (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => onAssignRole(row.original)}
              title="Assign mobile APK role"
            >
              <UserCog className="h-4 w-4" />
            </Button>
          )}
        </div>
      ),
    },
  ];

  const filters: FilterField[] = [
    {
      key: "apk_role",
      label: "APK role",
      type: "select",
      value: roleFilter,
      onChange: onRoleFilterChange,
      options: [
        { label: "All roles", value: FILTER_ALL },
        { label: "Admin", value: "admin" },
        { label: "Event Manager", value: "event_manager" },
        { label: "Agent", value: "agent" },
        { label: "Unassigned", value: "unassigned" },
      ],
    },
    {
      key: "status",
      label: "Status",
      type: "select",
      value: statusFilter,
      onChange: onStatusFilterChange,
      options: [
        { label: "All", value: FILTER_ALL },
        { label: "Active", value: "active" },
        { label: "Inactive", value: "inactive" },
      ],
    },
  ];

  return (
    <TableLayout
      title="Users"
      description="Assign each user to exactly one mobile APK role."
      sideActions={sideActions}
      filters={filters}
      filterColumnsPerRow={2}
    >
      <DataTable
        columns={columns}
        data={users}
        totalPageCount={Math.max(1, totalPages)}
        handlePagination={onPagination}
        tablePageSize={pageSize}
        currentIndex={pageIndex}
        isLoading={isLoading}
      />
    </TableLayout>
  );
}

export { FILTER_ALL as APK_ROLE_FILTER_ALL };
