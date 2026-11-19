"use client";

import { useState } from "react";
import { usePaginatedTable } from "@/hooks/usePaginatedTable";
import { DataTable } from "@/features/template/component/DataTable";
import { TableLayout } from "@/features/template/component/TableLayout";
import { ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Download, Plus, MoreHorizontal } from "lucide-react";

import { useGetRolesQuery } from "@/redux/api/roleApi";
import type { Role } from "@/redux/types/auth";
import type { FilterField, ActionButton } from "@/types/tableLayout";
import { useRouter } from "next/navigation";
import { Edit, Trash2 } from "lucide-react";
import { useDeleteRoleMutation } from "@/redux/api/roleApi";
import { toast } from "sonner";
import { useAuth } from "@/hooks/use-auth";

export default function RoleList() {
  const [statusFilter, setStatusFilter] = useState("");
  const { pageIndex, pageSize, handlePagination, queryParams } = usePaginatedTable([
    statusFilter,
  ]);

  const isActiveParam =
    statusFilter === "active"
      ? true
      : statusFilter === "inactive"
        ? false
        : undefined;

  const { data: rolesResponse, isLoading, isError, refetch } = useGetRolesQuery({
    ...queryParams,
    is_active: isActiveParam,
  });
  const data = rolesResponse?.data ?? [];
  const totalPages = rolesResponse?.meta?.totalPages ?? 1;
  const totalCount = rolesResponse?.meta?.total ?? 0;
  const [deleteRole] = useDeleteRoleMutation();
  const router = useRouter();
  const { user } = useAuth();

  const canMutateRole = (role: Role) => {
    if (!user?.structure_id) return true;
    return role.access_scope === "structure";
  };

  const columns: ColumnDef<Role>[] = [
    {
      accessorKey: "name",
      header: "Role Name",
      cell: ({ row }) => (
        <span className="font-semibold text-golden-classic">{row.getValue("name")}</span>
      ),
    },
    {
      accessorKey: "description",
      header: "Description",
      cell: ({ row }) => (
        <span className="text-[#D1D5DB]">{row.getValue("description") || "—"}</span>
      ),
    },
    {
      accessorKey: "access_scope",
      header: "Access",
      cell: ({ row }) => {
        const scope = (row.getValue("access_scope") as string) || "structure";
        const variant =
          scope === "private" ? "destructive" : scope === "public" ? "secondary" : "outline";
        return <Badge variant={variant}>{scope}</Badge>;
      },
    },
    {
      accessorKey: "permission_percentage",
      header: "Permission Coverage",
      cell: ({ row }) => {
        const percentage = row.getValue("permission_percentage") as number;
        return (
          <div className="flex items-center gap-2">
            <div className="w-full bg-[#132238] border border-[rgba(212,175,55,0.2)] rounded-full h-2 max-w-[100px]">
              <div
                className="bg-golden-classic h-2 rounded-full transition-all"
                style={{ width: `${percentage}%` }}
              ></div>
            </div>
            <span className="text-sm font-medium text-white">{percentage}%</span>
          </div>
        );
      },
    },
    {
      accessorKey: "is_active",
      header: "Status",
      cell: ({ row }) => {
        const isActive = row.getValue("is_active") as boolean;
        return (
          <Badge variant={isActive ? "default" : "secondary"}>
            {isActive ? "Active" : "Inactive"}
          </Badge>
        );
      },
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => {
        const role = row.original;
        const allow = canMutateRole(role);
        return (
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              disabled={!allow}
              onClick={() => router.push(`/users/roles/${role.role_id}`)}
              title={allow ? "Edit Role" : "Only structure-scoped roles can be edited here"}
              className="text-[#F0D77A] hover:text-white hover:bg-[rgba(212,175,55,0.2)]"
            >
              <Edit className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              disabled={!allow}
              onClick={async () => {
                if (!allow) return;
                if (window.confirm("Are you sure you want to delete this role?")) {
                  try {
                    await deleteRole(role.role_id).unwrap();
                    toast.success("Role deleted successfully");
                    refetch();
                  } catch (err: any) {
                    toast.error(err?.data?.message || "Failed to delete role");
                  }
                }
              }}
              title={allow ? "Delete Role" : "System roles cannot be deleted from this view"}
              className="text-red-400 hover:text-white hover:bg-red-600"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        );
      },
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

  // Actions
  const actions: ActionButton[] = [
    {
      label: "Export",
      icon: <Download className="h-4 w-4" />,
      variant: "outline",
      onClick: () => console.log("Export clicked"),
    },
    {
      label: "New Role",
      icon: <Plus className="h-4 w-4" />,
      variant: "default",
      onClick: () => router.push("roles/new"),
    },
  ];

  return (
    <TableLayout
      title="Role Management"
      description={
        isLoading ? "Loading roles…" : `${totalCount} role${totalCount === 1 ? "" : "s"} total`
      }
      actions={actions}
      filters={filters}
      filterColumnsPerRow={2}
    >
      <DataTable
        columns={columns}
        data={data}
        totalPageCount={Math.max(1, totalPages)}
        handlePagination={handlePagination}
        tablePageSize={pageSize}
        currentIndex={pageIndex}
      />
    </TableLayout>
  );
}
