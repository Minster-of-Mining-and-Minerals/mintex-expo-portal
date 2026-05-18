"use client";

import { useMemo, useState } from "react";
import { ColumnDef } from "@tanstack/react-table";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { usePaginatedTable } from "@/hooks/usePaginatedTable";
import { DataTable } from "@/features/template/component/tableList/DataTable";
import { TableLayout } from "@/features/template/component/tableList/TableLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  useGetAttendancePermissionCategoriesQuery,
  useCreateAttendancePermissionCategoryMutation,
  useUpdateAttendancePermissionCategoryMutation,
  useDeleteAttendancePermissionCategoryMutation,
} from "@/redux/api/attendancePermissionCategoryApi";
import type { AttendancePermissionCategory } from "@/redux/types/event";
import type { ActionButton, FilterField } from "@/types/tableLayout";
import { usePermissions } from "@/hooks/usePermissions";

export function AttendancePermissionCategoryTable() {
  const { check } = usePermissions();
  const canCreate = check({
    anyPermissions: ["ATTENDANCE_PERMISSION_CATEGORY:CREATE"],
  });
  const canUpdate = check({
    anyPermissions: ["ATTENDANCE_PERMISSION_CATEGORY:UPDATE"],
  });
  const canDelete = check({
    anyPermissions: ["ATTENDANCE_PERMISSION_CATEGORY:DELETE"],
  });

  const [statusFilter, setStatusFilter] = useState<string>("all");
  const { pageIndex, pageSize, handlePagination, queryParams } = usePaginatedTable([
    statusFilter,
  ]);

  const isActiveParam =
    statusFilter === "active"
      ? true
      : statusFilter === "inactive"
        ? false
        : undefined;

  const { data: categoriesResponse, isLoading, isFetching } =
    useGetAttendancePermissionCategoriesQuery({
      include_inactive: true,
      ...queryParams,
      is_active: isActiveParam,
    });

  const categories = categoriesResponse?.data ?? [];
  const totalPages = categoriesResponse?.meta?.totalPages ?? 1;
  const totalCount = categoriesResponse?.meta?.total ?? 0;

  const [createCategory, { isLoading: creating }] =
    useCreateAttendancePermissionCategoryMutation();
  const [updateCategory, { isLoading: updating }] =
    useUpdateAttendancePermissionCategoryMutation();
  const [deleteCategory, { isLoading: deleting }] =
    useDeleteAttendancePermissionCategoryMutation();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<AttendancePermissionCategory | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [sortOrder, setSortOrder] = useState("0");

  const openCreate = () => {
    setEditing(null);
    setName("");
    setDescription("");
    setSortOrder(String(totalCount + 1));
    setDialogOpen(true);
  };

  const openEdit = (cat: AttendancePermissionCategory) => {
    setEditing(cat);
    setName(cat.name);
    setDescription(cat.description ?? "");
    setSortOrder(String(cat.sort_order ?? 0));
    setDialogOpen(true);
  };

  const handleSave = async () => {
    const trimmedName = name.trim();
    if (!trimmedName) {
      toast.error("Name is required");
      return;
    }

    try {
      if (editing) {
        await updateCategory({
          id: editing.category_id,
          name: trimmedName,
          description: description.trim() || undefined,
          sort_order: Number(sortOrder) || 0,
        }).unwrap();
        toast.success("Category updated");
      } else {
        await createCategory({
          name: trimmedName,
          description: description.trim() || undefined,
          sort_order: Number(sortOrder) || 0,
        }).unwrap();
        toast.success("Category created");
      }
      setDialogOpen(false);
    } catch (error: unknown) {
      const err = error as { data?: { message?: string } };
      toast.error(err?.data?.message || "Failed to save category");
    }
  };

  const handleDeactivate = async (cat: AttendancePermissionCategory) => {
    if (!window.confirm(`Deactivate "${cat.name}"?`)) return;
    try {
      await deleteCategory(cat.category_id).unwrap();
      toast.success("Category deactivated");
    } catch (error: unknown) {
      const err = error as { data?: { message?: string } };
      toast.error(err?.data?.message || "Failed to deactivate category");
    }
  };

  const filters: FilterField[] = useMemo(
    () => [
      {
        key: "status",
        label: "Status",
        type: "select",
        placeholder: "All statuses",
        value: statusFilter,
        onChange: setStatusFilter,
        options: [
          { label: "All statuses", value: "all" },
          { label: "Active", value: "active" },
          { label: "Inactive", value: "inactive" },
        ],
      },
    ],
    [statusFilter]
  );

  const actions: ActionButton[] = useMemo(() => {
    if (!canCreate) return [];
    return [
      {
        label: "Add category",
        icon: <Plus className="h-4 w-4" />,
        variant: "default",
        onClick: openCreate,
      },
    ];
  }, [canCreate, totalCount]);

  const columns: ColumnDef<AttendancePermissionCategory>[] = useMemo(() => {
    const cols: ColumnDef<AttendancePermissionCategory>[] = [
      {
        accessorKey: "name",
        header: "Name",
        cell: ({ row }) => (
          <span className="font-medium text-[#094C81]">{row.getValue("name")}</span>
        ),
      },
      {
        accessorKey: "description",
        header: "Description",
        cell: ({ row }) => (
          <span className="text-sm text-gray-600 max-w-md truncate block">
            {row.getValue("description") || "—"}
          </span>
        ),
      },
      {
        accessorKey: "sort_order",
        header: "Order",
        cell: ({ row }) => (
          <span className="text-sm text-gray-700">{row.getValue("sort_order")}</span>
        ),
      },
      {
        accessorKey: "is_active",
        header: "Status",
        cell: ({ row }) => {
          const isActive = row.getValue("is_active") as boolean;
          return (
            <Badge variant={isActive !== false ? "default" : "secondary"}>
              {isActive !== false ? "Active" : "Inactive"}
            </Badge>
          );
        },
      },
    ];

    if (canUpdate || canDelete) {
      cols.push({
        id: "actions",
        header: "Actions",
        cell: ({ row }) => {
          const cat = row.original;
          return (
            <div className="flex items-center gap-1">
              {canUpdate && cat.is_active !== false && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  title="Edit category"
                  onClick={() => openEdit(cat)}
                >
                  <Pencil className="h-4 w-4 text-[#094C81]" />
                </Button>
              )}
              {canDelete && cat.is_active !== false && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="text-red-600"
                  title="Deactivate category"
                  disabled={deleting}
                  onClick={() => handleDeactivate(cat)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              )}
            </div>
          );
        },
      });
    }

    return cols;
  }, [canUpdate, canDelete, deleting]);

  return (
    <>
      <TableLayout
        title="Attendance permission categories"
        description={
          isLoading || isFetching
            ? "Loading categories…"
            : `Predefined absence reasons (Delivery, Sickness, etc.). ${totalCount} categor${totalCount === 1 ? "y" : "ies"} total.`
        }
        actions={actions}
        filters={filters}
        filterColumnsPerRow={1}
      >
        <DataTable
          columns={columns}
          data={categories}
          totalPageCount={Math.max(1, totalPages)}
          currentIndex={pageIndex}
          tablePageSize={pageSize}
          handlePagination={handlePagination}
        />
      </TableLayout>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editing ? "Edit category" : "New category"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label className="text-golden-dark">Name</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label className="text-golden-dark">Description</Label>
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
              />
            </div>
            <div className="space-y-2">
              <Label className="text-golden-dark">Sort order</Label>
              <Input
                type="number"
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleSave}
              disabled={creating || updating}
              className="bg-[#094C81] hover:bg-[#073a63]"
            >
              {creating || updating ? "Saving…" : "Save"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
