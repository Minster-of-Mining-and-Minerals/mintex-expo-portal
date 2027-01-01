"use client";

import { confirmDialog } from "@/components/common/confirm-dialog";
import { useState } from "react";
import { usePaginatedTable } from "@/hooks/usePaginatedTable";
import { DataTable } from "@/features/template/component/tableList/DataTable";
import { TableLayout } from "@/features/template/component/tableList/TableLayout";
import { ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Download, Plus, Edit, Trash2 } from "lucide-react";

import { useGetPermissionGroupsQuery, useDeletePermissionGroupMutation } from "@/redux/api/permissionGroupApi";
import type { PermissionGroup } from "@/redux/types/permissionGroup";
import type { FilterField, ActionButton } from "@/types/tableLayout";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

export interface PermissionGroupListProps {
  structure_id?: string;
  hideLayout?: boolean;
  sideActions?: ActionButton[];
}
export default function PermissionGroupList({ structure_id, hideLayout = false, sideActions }: PermissionGroupListProps) {
  const [statusFilter, setStatusFilter] = useState("");
  const { pageIndex, pageSize, handlePagination, queryParams } = usePaginatedTable([
    statusFilter,
    structure_id ?? "",
  ]);

  const isActiveParam =
    statusFilter === "active"
      ? true
      : statusFilter === "inactive"
        ? false
        : undefined;

  const { data: groupsResponse, isLoading, refetch } = useGetPermissionGroupsQuery({
    structure_id,
    ...queryParams,
    is_active: isActiveParam,
  });
  const data = groupsResponse?.data ?? [];
  const totalPages = groupsResponse?.meta?.totalPages ?? 1;
  const totalCount = groupsResponse?.meta?.total ?? 0;
  const [deleteGroup] = useDeletePermissionGroupMutation();
  const router = useRouter();

  const columns: ColumnDef<PermissionGroup>[] = [
    {
      accessorKey: "name",
      header: "Group Name",
      cell: ({ row }) => (
        <span className="font-semibold text-primary">{row.getValue("name")}</span>
      ),
    },
    {
      accessorKey: "description",
      header: "Description",
      cell: ({ row }) => (
        <span className="text-slate-600">{row.getValue("description") || "—"}</span>
      ),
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
        const group = row.original;
        return (
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => router.push(`/admin/users/permission-groups/${group.permission_group_id}`)}
              title="Edit Group"
              className="text-primary hover:text-slate-900 hover:bg-slate-50"
            >
              <Edit className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={async () => {
                if (await confirmDialog({ title: "Delete this permission group?", description: "Users in the group lose the permissions it gives.", confirmLabel: "Delete group", destructive: true })) {
                  try {
                    await deleteGroup(group.permission_group_id).unwrap();
                    toast.success("Permission group deleted successfully");
                    refetch();
                  } catch (err: any) {
                    toast.error(err?.data?.message || "Failed to delete group");
                  }
                }
              }}
              title="Delete Group"
              className="text-red-700 hover:bg-red-50 hover:text-red-800"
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
      label: "New Group",
      icon: <Plus className="h-4 w-4" />,
      variant: "default",
      onClick: () => router.push("/admin/users/permission-groups/new"),
    },
  ];

  return (
    <TableLayout
      title={hideLayout ? undefined : "Permission Group Management"}
      description={
        hideLayout
          ? undefined
          : isLoading
            ? "Loading groups…"
            : `${totalCount} group${totalCount === 1 ? "" : "s"} total`
      }
      actions={actions}
      sideActions={sideActions}
      // filters={filters}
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
