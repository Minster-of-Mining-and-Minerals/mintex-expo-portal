"use client";

import { useState } from "react";
import { ColumnDef } from "@tanstack/react-table";
import { Eye, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { DataTable } from "@/features/template/component/tableList/DataTable";
import { TableLayout } from "@/features/template/component/tableList/TableLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { UserNameCell } from "@/components/common/UserNameCell";
import { formatStatus } from "@/utils/statusFormatter";
import { useRouter } from "@/i18n/navigation";
import { useRemoveUserFromDepartmentMutation } from "@/redux/api/departmentApi";
import type { Department } from "@/redux/types/department";
import { PermissionGuard } from "@/utils/PermissionGuard";

type DepartmentUser = NonNullable<Department["users"]>[number];

interface DepartmentUsersListProps {
  users: DepartmentUser[];
  isLoading?: boolean;
  onAssignClick?: () => void;
}

export default function DepartmentUsersList({
  users,
  isLoading = false,
  onAssignClick,
}: DepartmentUsersListProps) {
  const router = useRouter();
  const [pageIndex, setPageIndex] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [removeUser, { isLoading: isRemoving }] =
    useRemoveUserFromDepartmentMutation();

  const handleRemove = async (userId: string) => {
    if (!confirm("Remove this user from the department?")) return;
    try {
      await removeUser({ user_id: userId }).unwrap();
      toast.success("User removed from department");
    } catch (err: unknown) {
      const error = err as { data?: { message?: string } };
      toast.error(error?.data?.message || "Failed to remove user");
    }
  };

  const columns: ColumnDef<DepartmentUser>[] = [
    {
      accessorKey: "full_name",
      header: "Full Name",
      cell: ({ row }) => (
        <UserNameCell fullName={row.original.full_name} />
      ),
    },
    {
      accessorKey: "email",
      header: "Email",
      cell: ({ row }) => <span>{row.getValue("email")}</span>,
    },
    {
      accessorKey: "is_active",
      header: "Status",
      cell: ({ row }) => {
        const active = row.getValue("is_active") as boolean;
        return (
          <Badge
            className="text-white"
            variant={active ? "default" : "secondary"}
          >
            {formatStatus(active ? "Active" : "Inactive")}
          </Badge>
        );
      },
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => (
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            title="View user"
            onClick={() => router.push(`/users/list/${row.original.user_id}`)}
          >
            <Eye className="h-4 w-4" />
          </Button>
          <PermissionGuard requireAll={["DEPARTMENTS:ASSIGN_USERS"]}>
            <Button
              variant="ghost"
              size="icon"
              className="text-red-500 hover:bg-red-50"
              title="Remove from department"
              disabled={isRemoving}
              onClick={() => handleRemove(row.original.user_id)}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </PermissionGuard>
        </div>
      ),
    },
  ];

  const paginatedUsers = users.slice(
    pageIndex * pageSize,
    pageIndex * pageSize + pageSize
  );
  const totalPages = Math.max(1, Math.ceil(users.length / pageSize));

  return (
    <TableLayout
      title="Department users"
      description={
        isLoading
          ? "Loading users…"
          : `${users.length} user${users.length === 1 ? "" : "s"} assigned`
      }
      actions={
        onAssignClick
          ? [
              {
                label: "Assign users",
                variant: "default",
                permissions: ["DEPARTMENTS:ASSIGN_USERS"],
                onClick: onAssignClick,
              },
            ]
          : []
      }
    >
      {users.length === 0 && !isLoading ? (
        <p className="py-8 text-center text-sm text-muted-foreground">
          No users assigned to this department yet.
        </p>
      ) : (
        <DataTable
          columns={columns}
          data={paginatedUsers}
          totalPageCount={totalPages}
          handlePagination={(index, size) => {
            setPageIndex(index);
            setPageSize(size);
          }}
          tablePageSize={pageSize}
          currentIndex={pageIndex}
        />
      )}
    </TableLayout>
  );
}
