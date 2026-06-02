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
  useGetPrioritiesQuery,
  useDeletePriorityMutation,
  useReorderPrioritiesMutation,
} from "@/redux/api/issuePriorityApi";
import { PriorityBadge } from "./components/PriorityBadge";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import type { IssuePriority } from "@/redux/types/issue";
import { PriorityFormModal } from "./modals/PriorityFormModal";
import { ESCALATION_MODE_OPTIONS } from "./priority/priorityFormTypes";
import { formatReopenWindow } from "@/utils/issueReopenWindow";
import { PermissionGuard } from "@/utils/PermissionGuard";

function modeLabel(mode: string) {
  return (
    ESCALATION_MODE_OPTIONS.find((o) => o.value === mode)?.label || mode
  );
}

export default function PriorityManagement() {
  const { data: priorities = [], isLoading } = useGetPrioritiesQuery();
  const [deletePriority] = useDeletePriorityMutation();
  const [reorderPriorities, { isLoading: reordering }] =
    useReorderPrioritiesMutation();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<IssuePriority | null>(null);
  const [ordered, setOrdered] = useState<IssuePriority[]>([]);

  const sorted = useMemo(
    () => [...priorities].sort((a, b) => a.sort_order - b.sort_order),
    [priorities]
  );

  const displayList = ordered.length ? ordered : sorted;

  const openCreate = () => {
    setEditing(null);
    setModalOpen(true);
  };

  const openEdit = (p: IssuePriority) => {
    setEditing(p);
    setModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    try {
      await deletePriority(id).unwrap();
      toast.success("Priority deactivated");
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
    const withOrder = list.map((p, i) => ({ ...p, sort_order: i }));
    setOrdered(withOrder);
    try {
      await reorderPriorities({
        items: withOrder.map((p, i) => ({
          priority_id: p.priority_id,
          sort_order: i,
        })),
      }).unwrap();
      toast.success("Order updated");
      setOrdered([]);
    } catch (e: unknown) {
      setOrdered([]);
      toast.error(
        (e as { data?: { message?: string } })?.data?.message || "Reorder failed"
      );
    }
  };

  const nextSortOrder =
    sorted.length > 0 ? Math.max(...sorted.map((p) => p.sort_order)) + 1 : 0;

  return (
    <>
      <TableLayout
        title="Complaint priorities"
        description="Configure dynamic escalation rules, SLA timings, and resolution policies. Drag order controls display priority in lists."
        actions={[
          {
            label: "Add priority",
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
                <th className="text-left p-3">Priority</th>
                <th className="text-left p-3">Code</th>
                <th className="text-left p-3">Escalation</th>
                <th className="text-left p-3">SLA</th>
                <th className="text-left p-3">Reopen wait</th>
                <th className="text-left p-3">Auto</th>
                <th className="text-left p-3">Policies</th>
                <th className="text-right p-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading && (
                <tr>
                  <td colSpan={10} className="p-4 text-muted-foreground">
                    Loading…
                  </td>
                </tr>
              )}
              {displayList.map((p, index) => (
                <tr
                  key={p.priority_id}
                  className={`border-t ${!p.is_active ? "opacity-50" : ""}`}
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
                  <td className="p-3">
                    <PriorityBadge priority={p} />
                  </td>
                  <td className="p-3 font-mono text-xs">{p.code}</td>
                  <td className="p-3 text-xs max-w-[140px]">
                    {modeLabel(p.escalation_mode)}
                  </td>
                  <td className="p-3">{p.sla_hours ?? "—"}h</td>
                  <td className="p-3 text-xs">
                    {formatReopenWindow(p.reopen_after_value, p.reopen_after_unit)}
                  </td>
                  <td className="p-3">
                    {p.auto_escalate_enabled ? (
                      <Badge variant="outline" className="text-xs">
                        {p.auto_escalate_after_hours ?? "?"}h
                      </Badge>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="p-3">
                    <div className="flex flex-wrap gap-1">
                      {p.require_approval_before_close && (
                        <Badge variant="secondary" className="text-[10px]">
                          Close approval
                        </Badge>
                      )}
                      {p.require_top_department_review && (
                        <Badge variant="secondary" className="text-[10px]">
                          Top dept
                        </Badge>
                      )}
                      {p.require_structure_admin_approval && (
                        <Badge variant="secondary" className="text-[10px]">
                          Admin
                        </Badge>
                      )}
                      {!p.require_approval_before_close &&
                        !p.require_top_department_review &&
                        !p.require_structure_admin_approval &&
                        "—"}
                    </div>
                  </td>
                  <td className="p-3 text-right space-x-1">
                    <PermissionGuard requireAll={["ISSUE_PRIORITIES:UPDATE"]}>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => openEdit(p)}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                    </PermissionGuard>
                    <PermissionGuard requireAll={["ISSUE_PRIORITIES:DELETE"]}>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-red-500"
                        onClick={() => handleDelete(p.priority_id)}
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

      <PriorityFormModal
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


