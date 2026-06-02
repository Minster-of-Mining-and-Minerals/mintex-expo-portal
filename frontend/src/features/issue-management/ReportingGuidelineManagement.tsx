"use client";

import { useMemo, useState } from "react";
import { Plus, Edit, Trash2, ChevronUp, ChevronDown } from "lucide-react";
import { TableLayout } from "@/features/template/component/tableList/TableLayout";
import {
  useGetReportingGuidelinesQuery,
  useDeleteReportingGuidelineMutation,
  useReorderReportingGuidelinesMutation,
} from "@/redux/api/issueReportingGuidelineApi";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import type { IssueReportingGuideline } from "@/redux/types/issueReportingGuideline";
import { ReportingGuidelineFormModal } from "./modals/ReportingGuidelineFormModal";
import { PermissionGuard } from "@/utils/PermissionGuard";

export default function ReportingGuidelineManagement() {
  const { data: guidelines = [], isLoading } = useGetReportingGuidelinesQuery();
  const [deleteGuideline] = useDeleteReportingGuidelineMutation();
  const [reorder, { isLoading: reordering }] =
    useReorderReportingGuidelinesMutation();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<IssueReportingGuideline | null>(null);
  const [ordered, setOrdered] = useState<IssueReportingGuideline[]>([]);

  const sorted = useMemo(
    () => [...guidelines].sort((a, b) => a.sort_order - b.sort_order),
    [guidelines]
  );
  const displayList = ordered.length ? ordered : sorted;

  const openCreate = () => {
    setEditing(null);
    setModalOpen(true);
  };

  const openEdit = (row: IssueReportingGuideline) => {
    setEditing(row);
    setModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteGuideline(id).unwrap();
      toast.success("Guideline deactivated");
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
    const withOrder = list.map((g, i) => ({ ...g, sort_order: i }));
    setOrdered(withOrder);
    try {
      await reorder({
        items: withOrder.map((g, i) => ({
          guideline_id: g.guideline_id,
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
    sorted.length > 0 ? Math.max(...sorted.map((g) => g.sort_order)) + 1 : 0;

  return (
    <>
      <TableLayout
        title="Complaint reporting guidelines"
        description="Configure the checklist shown beside the raise-complaint form. Active sections appear to users with permission to create complaints."
        actions={[
          {
            label: "Add section",
            icon: <Plus className="h-4 w-4" />,
            onClick: openCreate,
            permissions: ["ISSUE_REPORTING_GUIDELINES:CREATE"],
          },
        ]}
      >
        <div className="rounded-lg border bg-card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-muted/50">
              <tr>
                <th className="text-left p-3 w-24">Order</th>
                <th className="text-left p-3">Section</th>
                <th className="text-left p-3">Items</th>
                <th className="text-left p-3">Status</th>
                <th className="text-right p-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading && (
                <tr>
                  <td colSpan={5} className="p-6 text-center text-muted-foreground">
                    Loading…
                  </td>
                </tr>
              )}
              {!isLoading && displayList.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-6 text-center text-muted-foreground">
                    No guidelines yet. Add a section to get started.
                  </td>
                </tr>
              )}
              {displayList.map((row, index) => (
                <tr key={row.guideline_id} className="border-t border-border">
                  <td className="p-3">
                    <div className="flex items-center gap-1">
                      <span className="tabular-nums text-muted-foreground w-6">
                        {index + 1}
                      </span>
                      <PermissionGuard
                        requireAll={["ISSUE_REPORTING_GUIDELINES:UPDATE"]}
                      >
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          disabled={index === 0 || reordering}
                          onClick={() => moveItem(index, "up")}
                        >
                          <ChevronUp className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          disabled={
                            index === displayList.length - 1 || reordering
                          }
                          onClick={() => moveItem(index, "down")}
                        >
                          <ChevronDown className="h-4 w-4" />
                        </Button>
                      </PermissionGuard>
                    </div>
                  </td>
                  <td className="p-3 font-medium">{row.section}</td>
                  <td className="p-3 text-muted-foreground">
                    {row.items?.length ?? 0} item
                    {(row.items?.length ?? 0) === 1 ? "" : "s"}
                  </td>
                  <td className="p-3">
                    <Badge variant={row.is_active ? "default" : "secondary"}>
                      {row.is_active ? "Active" : "Inactive"}
                    </Badge>
                  </td>
                  <td className="p-3 text-right">
                    <div className="flex justify-end gap-1">
                      <PermissionGuard
                        requireAll={["ISSUE_REPORTING_GUIDELINES:UPDATE"]}
                      >
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openEdit(row)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                      </PermissionGuard>
                      <PermissionGuard
                        requireAll={["ISSUE_REPORTING_GUIDELINES:DELETE"]}
                      >
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDelete(row.guideline_id)}
                          disabled={!row.is_active}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </PermissionGuard>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </TableLayout>

      <ReportingGuidelineFormModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        editing={editing}
        nextSortOrder={nextSortOrder}
      />
    </>
  );
}
