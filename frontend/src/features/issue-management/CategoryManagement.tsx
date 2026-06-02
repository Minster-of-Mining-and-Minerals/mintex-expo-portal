"use client";

import { useMemo, useState } from "react";
import {
  Plus,
  Edit,
  Trash2,
  ChevronUp,
  ChevronDown,
  GripVertical,
} from "lucide-react";
import { TableLayout } from "@/features/template/component/tableList/TableLayout";
import {
  useGetIssueCategoriesQuery,
  useDeleteIssueCategoryMutation,
  useReorderIssueCategoriesMutation,
} from "@/redux/api/issueCategoryApi";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import type { IssueCategory } from "@/redux/types/issue";
import { CategoryFormModal } from "./modals/CategoryFormModal";
import { PermissionGuard } from "@/utils/PermissionGuard";

export default function CategoryManagement() {
  const { data: categories = [], isLoading } = useGetIssueCategoriesQuery();
  const [deleteCategory] = useDeleteIssueCategoryMutation();
  const [reorderCategories, { isLoading: reordering }] =
    useReorderIssueCategoriesMutation();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<IssueCategory | null>(null);
  const [ordered, setOrdered] = useState<IssueCategory[]>([]);

  const sorted = useMemo(
    () => [...categories].sort((a, b) => a.sort_order - b.sort_order),
    [categories]
  );

  const displayList = ordered.length ? ordered : sorted;

  const openCreate = () => {
    setEditing(null);
    setModalOpen(true);
  };

  const openEdit = (c: IssueCategory) => {
    setEditing(c);
    setModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteCategory(id).unwrap();
      toast.success("Category deactivated");
    } catch (e: unknown) {
      toast.error(
        (e as { data?: { message?: string } })?.data?.message || "Delete failed"
      );
    }
  };

  const moveItem = async (index: number, direction: "up" | "down") => {
    const list = [...displayList];
    const target = direction === "up" ? index - 1 : index + 1;
    if (target < 0 || target >= list.length) return;
    [list[index], list[target]] = [list[target], list[index]];
    const withOrder = list.map((c, i) => ({ ...c, sort_order: i }));
    setOrdered(withOrder);
    try {
      await reorderCategories({
        items: withOrder.map((c, i) => ({
          issue_category_id: c.issue_category_id,
          sort_order: i,
        })),
      }).unwrap();
      toast.success("Order updated");
      setOrdered([]);
    } catch {
      setOrdered([]);
      toast.error("Reorder failed");
    }
  };

  const nextSortOrder =
    sorted.length > 0 ? Math.max(...sorted.map((c) => c.sort_order)) + 1 : 0;

  return (
    <>
      <TableLayout
        title="Complaint categories"
        description="Configure categories shown on the complaint creation form. Only active categories are selectable by users."
        actions={[
          {
            label: "Add category",
            icon: <Plus className="h-4 w-4" />,
            onClick: openCreate,
          },
        ]}
      >
        <div className="rounded-lg border bg-white overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-muted/50">
              <tr>
                <th className="w-10 p-3" />
                <th className="text-left p-3">Order</th>
                <th className="text-left p-3">Name</th>
                <th className="text-left p-3">Code</th>
                <th className="text-left p-3">Status</th>
                <th className="text-right p-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading && (
                <tr>
                  <td colSpan={6} className="p-4 text-muted-foreground">
                    Loading…
                  </td>
                </tr>
              )}
              {displayList.map((c, index) => (
                <tr
                  key={c.issue_category_id}
                  className={`border-t ${!c.is_active ? "opacity-50" : ""}`}
                >
                  <td className="p-2 text-muted-foreground">
                    <GripVertical className="h-4 w-4 mx-auto" />
                  </td>
                  <td className="p-2">
                    <div className="flex flex-col gap-0.5">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6"
                        disabled={index === 0 || reordering}
                        onClick={() => moveItem(index, "up")}
                      >
                        <ChevronUp className="h-3 w-3" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6"
                        disabled={
                          index === displayList.length - 1 || reordering
                        }
                        onClick={() => moveItem(index, "down")}
                      >
                        <ChevronDown className="h-3 w-3" />
                      </Button>
                    </div>
                  </td>
                  <td className="p-3 font-medium">{c.name}</td>
                  <td className="p-3 font-mono text-xs">{c.code}</td>
                  <td className="p-3">
                    <Badge variant={c.is_active ? "default" : "secondary"}>
                      {c.is_active ? "Active" : "Inactive"}
                    </Badge>
                  </td>
                  <td className="p-3 text-right space-x-1">
                    <PermissionGuard requireAll={["ISSUE_CATEGORIES:UPDATE"]}>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => openEdit(c)}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                    </PermissionGuard>
                    <PermissionGuard requireAll={["ISSUE_CATEGORIES:DELETE"]}>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-red-500"
                        onClick={() => handleDelete(c.issue_category_id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </PermissionGuard>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </TableLayout>

      <CategoryFormModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        editing={editing}
        nextSortOrder={nextSortOrder}
      />
    </>
  );
}
