"use client";

import { confirmDialog } from "@/components/common/confirm-dialog";
import { useState } from "react";
import { UserPlus, Eye, Trash2 } from "lucide-react";
import { ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/features/template/component/tableList/DataTable";
import { TableLayout } from "@/features/template/component/tableList/TableLayout";
import type { FilterField, ActionButton } from "@/types/tableLayout";
import type { User } from "@/redux/types/user";
import { formatStatus } from "@/utils/statusFormatter";
import { UserNameCell } from "@/components/common/UserNameCell";
import { useRouter } from "@/i18n/navigation";
import { toast } from "sonner";
import type { MobileApkRoleCode } from "@/redux/types/mobileApkRole";
import { useRemoveUserFromMobileApkRoleMutation } from "@/redux/api/mobileApkRoleApi";
import { MobileApkAddMembersModal } from "./MobileApkAddMembersModal";

interface MobileApkRoleUserManagementProps {
  roleCode: MobileApkRoleCode;
  users: User[];
  isLoading?: boolean;
  canAssign?: boolean;
}

export function MobileApkRoleUserManagement({
  roleCode,
  users,
  isLoading,
  canAssign = true,
}: MobileApkRoleUserManagementProps) {
  const router = useRouter();
  const [pageIndex, setPageIndex] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [statusFilter, setStatusFilter] = useState("");
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  const [removeUser, { isLoading: isRemoving }] =
    useRemoveUserFromMobileApkRoleMutation();

  const handleRemove = async (userId: string) => {
    if (!(await confirmDialog({ title: "Remove this user from the mobile APK role?", description: "They lose the access this role gives in the mobile app.", confirmLabel: "Remove user", destructive: true }))) return;
    try {
      await removeUser({ code: roleCode, userId }).unwrap();
      toast.success("User removed from role");
    } catch (e: unknown) {
      toast.error(
        (e as { data?: { message?: string } })?.data?.message ||
          "Failed to remove user"
      );
    }
  };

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
      accessorKey: "email",
      header: "Email",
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
          <Badge status={isActive ? "active" : "inactive"}>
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
            onClick={() => router.push(`/admin/users/list/${row.original.user_id}`)}
            title="View profile"
          >
            <Eye className="h-4 w-4" />
          </Button>
          {canAssign && (
            <Button
              variant="ghost"
              size="icon"
              className="text-red-500 hover:text-red-700 hover:bg-red-50"
              onClick={() => handleRemove(row.original.user_id)}
              title="Remove from role"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          )}
        </div>
      ),
    },
  ];

  const filters: FilterField[] = [
    {
      key: "status",
      label: "Status",
      type: "multiselect",
      placeholder: "Select status",
      value: statusFilter,
      onChange: setStatusFilter,
      options: [
        { label: "Active", value: "active" },
        { label: "Inactive", value: "inactive" },
      ],
    },
  ];

  const filteredData = users.filter((u) => {
    if (statusFilter === "active") return u.is_active === true;
    if (statusFilter === "inactive") return u.is_active === false;
    return true;
  });

  const actions: ActionButton[] = canAssign
    ? [
        {
          label: "Add member",
          icon: <UserPlus className="h-4 w-4" />,
          variant: "default",
          onClick: () => setIsAddModalOpen(true),
        },
      ]
    : [];

  return (
    <div className="space-y-4 mt-8 pt-8 border-t w-full">
      <div>
        <h3 className="text-xl font-bold text-primary">Role members</h3>
        <p className="text-sm text-muted-foreground mt-1">
          Assign users to this mobile APK role. Reassigning a user from another
          role moves them here automatically.
        </p>
      </div>

      <TableLayout actions={actions} filters={filters} filterColumnsPerRow={1}>
        <DataTable
          columns={columns}
          data={filteredData}
          totalPageCount={Math.max(1, Math.ceil(filteredData.length / pageSize))}
          handlePagination={(idx, size) => {
            setPageIndex(idx);
            setPageSize(size);
          }}
          tablePageSize={pageSize}
          currentIndex={pageIndex}
          isLoading={isLoading || isRemoving}
        />
      </TableLayout>

      <MobileApkAddMembersModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        roleCode={roleCode}
        existingUserIds={users.map((u) => u.user_id)}
      />
    </div>
  );
}
