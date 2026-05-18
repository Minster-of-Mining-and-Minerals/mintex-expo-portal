"use client";

import { useState } from "react";
import { toast } from "sonner";
import { ClipboardList, Pencil, Plus, Trash2 } from "lucide-react";
import {
  useGetAttendancePermissionCategoriesQuery,
  useCreateAttendancePermissionCategoryMutation,
  useUpdateAttendancePermissionCategoryMutation,
  useDeleteAttendancePermissionCategoryMutation,
} from "@/redux/api/attendancePermissionCategoryApi";
import type { AttendancePermissionCategory } from "@/redux/types/event";
import { usePermissions } from "@/hooks/usePermissions";
import Loading01 from "@/features/template/component/Loading/Loading01";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export default function AttendancePermissionCategoriesPage() {
  const { check, isLoading: permLoading } = usePermissions();
  const canRead = check({
    anyPermissions: ["ATTENDANCE_PERMISSION_CATEGORY:READ"],
  });
  const canCreate = check({
    anyPermissions: ["ATTENDANCE_PERMISSION_CATEGORY:CREATE"],
  });
  const canUpdate = check({
    anyPermissions: ["ATTENDANCE_PERMISSION_CATEGORY:UPDATE"],
  });
  const canDelete = check({
    anyPermissions: ["ATTENDANCE_PERMISSION_CATEGORY:DELETE"],
  });

  const { data: categories = [], isLoading } =
    useGetAttendancePermissionCategoriesQuery(
      { include_inactive: true },
      { skip: !canRead }
    );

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
    setSortOrder(String((categories?.length ?? 0) + 1));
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

  if (permLoading) return <Loading01 />;
  if (!canRead) {
    return (
      <p className="p-6 text-sm text-gray-600">
        You do not have permission to manage attendance permission categories.
      </p>
    );
  }

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <Card>
        <CardHeader className="flex flex-row items-start justify-between gap-4">
          <div>
            <CardTitle className="flex items-center gap-2">
              <ClipboardList className="h-5 w-5 text-[#094C81]" />
              Attendance permission categories
            </CardTitle>
            <CardDescription>
              Predefined reasons used when granting absence permissions after a
              session is completed (Delivery, Sickness, Job Related, etc.).
            </CardDescription>
          </div>
          {canCreate && (
            <Button
              type="button"
              onClick={openCreate}
              className="bg-[#094C81] hover:bg-[#073a63] shrink-0"
            >
              <Plus className="h-4 w-4 mr-1" />
              Add category
            </Button>
          )}
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <Loading01 />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Order</TableHead>
                  <TableHead>Status</TableHead>
                  {(canUpdate || canDelete) && (
                    <TableHead className="text-right">Actions</TableHead>
                  )}
                </TableRow>
              </TableHeader>
              <TableBody>
                {categories.map((cat) => (
                  <TableRow key={cat.category_id}>
                    <TableCell className="font-medium">{cat.name}</TableCell>
                    <TableCell className="text-sm text-gray-600 max-w-xs truncate">
                      {cat.description || "—"}
                    </TableCell>
                    <TableCell>{cat.sort_order}</TableCell>
                    <TableCell>
                      {cat.is_active !== false ? (
                        <Badge className="bg-green-100 text-green-800">Active</Badge>
                      ) : (
                        <Badge variant="outline">Inactive</Badge>
                      )}
                    </TableCell>
                    {(canUpdate || canDelete) && (
                      <TableCell className="text-right space-x-1">
                        {canUpdate && cat.is_active !== false && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => openEdit(cat)}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                        )}
                        {canDelete && cat.is_active !== false && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="text-red-600"
                            disabled={deleting}
                            onClick={() => handleDeactivate(cat)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editing ? "Edit category" : "New category"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>Name</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
              />
            </div>
            <div className="space-y-2">
              <Label>Sort order</Label>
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
    </div>
  );
}
