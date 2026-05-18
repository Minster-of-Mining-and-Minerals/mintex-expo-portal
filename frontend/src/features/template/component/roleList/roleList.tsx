"use client";

import { useState } from "react";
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
  const { data = [], isLoading, isError, refetch } = useGetRolesQuery();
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
        <span className="font-medium text-blue-600">{row.getValue("name")}</span>
      ),
    },
    {
      accessorKey: "description",
      header: "Description",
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
            <div className="w-full bg-gray-200 rounded-full h-2 max-w-[100px]">
              <div
                className="bg-blue-600 h-2 rounded-full transition-all"
                style={{ width: `${percentage}%` }}
              ></div>
            </div>
            <span className="text-sm font-medium">{percentage}%</span>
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
            >
              <Edit className="h-4 w-4 text-blue-600" />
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
            >
              <Trash2 className="h-4 w-4 text-red-600" />
            </Button>
          </div>
        );
      },
    },
  ];

  // Pagination states
  const [pageIndex, setPageIndex] = useState(0);
  const [pageSize, setPageSize] = useState(10);

  const handlePagination = (index: number, size: number) => {
    setPageIndex(index);
    setPageSize(size);
  };

  // Filters
  const [statusFilter, setStatusFilter] = useState("");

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

  // Apply filters locally (client-side)
  const filteredData = data.filter((role) => {
    if (statusFilter === "active") return role.is_active === true;
    if (statusFilter === "inactive") return role.is_active === false;
    return true;
  });

  // Pagination slice
  const paginatedData = filteredData.slice(
    pageIndex * pageSize,
    pageIndex * pageSize + pageSize
  );

  return (
    <TableLayout
      title="Role Management"
      description="View and manage user roles"
      actions={actions}
      filters={filters}
      filterColumnsPerRow={2}
    >
      <DataTable
        columns={columns}
        data={paginatedData}
        totalPageCount={Math.ceil(filteredData.length / pageSize)}
        handlePagination={handlePagination}
        tablePageSize={pageSize}
        currentIndex={pageIndex}
      />
    </TableLayout>
  );
}
