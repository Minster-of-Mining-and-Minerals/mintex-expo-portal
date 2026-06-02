"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  useCreatePriorityMutation,
  useUpdatePriorityMutation,
  usePreviewEscalationFlowMutation,
} from "@/redux/api/issuePriorityApi";
import { useGetStructuresQuery } from "@/redux/api/structureApi";
import { useGetDepartmentsQuery } from "@/redux/api/departmentApi";
import { LIST_ALL_PARAMS } from "@/redux/utils/paginatedResponse";
import type { IssuePriority } from "@/redux/types/issue";
import type { EscalationPreviewData } from "@/redux/types/issue";
import {
  defaultPriorityFormState,
  priorityToFormState,
  formStateToPayload,
  formStateToPreviewConfig,
  ESCALATION_MODE_OPTIONS,
  REOPEN_AFTER_UNIT_OPTIONS,
  REOPEN_WINDOW_PRESETS,
  type PriorityFormState,
} from "../priority/priorityFormTypes";
import { formatReopenWindow } from "@/utils/issueReopenWindow";
import { EscalationFlowPreview } from "../components/EscalationFlowPreview";
import { PriorityBadge } from "../components/PriorityBadge";

interface PriorityFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  editing: IssuePriority | null;
  nextSortOrder?: number;
}

export function PriorityFormModal({
  isOpen,
  onClose,
  editing,
  nextSortOrder = 0,
}: PriorityFormModalProps) {
  const [form, setForm] = useState<PriorityFormState>(defaultPriorityFormState);
  const [previewStructureId, setPreviewStructureId] = useState("");
  const [previewDepartmentId, setPreviewDepartmentId] = useState("");
  const [previewData, setPreviewData] = useState<EscalationPreviewData | null>(null);

  const [createPriority, { isLoading: creating }] = useCreatePriorityMutation();
  const [updatePriority, { isLoading: updating }] = useUpdatePriorityMutation();
  const [previewFlow, { isLoading: previewing }] = usePreviewEscalationFlowMutation();

  const { data: structuresResponse } = useGetStructuresQuery(
    { ...LIST_ALL_PARAMS, is_active: true },
    { skip: !isOpen }
  );
  const structures = structuresResponse?.data ?? [];

  const targetStructureId =
    form.target_structure_id || previewStructureId;

  const { data: targetDeptsResponse } = useGetDepartmentsQuery(
    { ...LIST_ALL_PARAMS, structure_id: targetStructureId, is_active: true },
    { skip: !isOpen || !targetStructureId }
  );

  const { data: previewDeptsResponse } = useGetDepartmentsQuery(
    { ...LIST_ALL_PARAMS, structure_id: previewStructureId, is_active: true },
    { skip: !isOpen || !previewStructureId }
  );

  const previewDepartments = previewDeptsResponse?.data ?? [];
  const targetDepartments = targetDeptsResponse?.data ?? [];

  useEffect(() => {
    if (!isOpen) return;
    if (editing) {
      setForm(priorityToFormState(editing));
    } else {
      setForm(defaultPriorityFormState());
    }
    setPreviewData(null);
    setPreviewStructureId("");
    setPreviewDepartmentId("");
  }, [isOpen, editing]);

  const patch = (partial: Partial<PriorityFormState>) =>
    setForm((f) => ({ ...f, ...partial }));

  const needsTargetStructure =
    form.escalation_mode === "DIRECT_TO_SPECIFIC_STRUCTURE" ||
    form.escalation_mode === "DIRECT_TO_SPECIFIC_DEPARTMENT";
  const needsTargetDepartment =
    form.escalation_mode === "DIRECT_TO_SPECIFIC_DEPARTMENT";

  const previewBadge = useMemo(
    () =>
      form.name
        ? ({
            priority_id: "preview",
            name: form.name,
            code: form.code || "PREVIEW",
            color: form.color,
            escalation_mode: form.escalation_mode,
            auto_escalate_enabled: form.auto_escalate_enabled,
            max_department_levels_to_skip: 0,
            max_structure_levels_to_skip: 0,
            require_approval_before_close: form.require_approval_before_close,
            require_top_department_review: form.require_top_department_review,
            require_structure_admin_approval: form.require_structure_admin_approval,
            is_active: true,
            sort_order: 0,
          } as IssuePriority)
        : null,
    [form]
  );

  const runPreview = async () => {
    if (!previewStructureId || !previewDepartmentId) {
      toast.error("Select preview structure and department");
      return;
    }
    try {
      const data = await previewFlow({
        structure_id: previewStructureId,
        department_id: previewDepartmentId,
        priority_id: editing?.priority_id,
        priority_config: formStateToPreviewConfig(form),
      }).unwrap();
      setPreviewData(data);
    } catch (e: unknown) {
      toast.error(
        (e as { data?: { message?: string } })?.data?.message ||
          "Preview failed"
      );
    }
  };

  const save = async () => {
    if (!form.name.trim() || !form.code.trim()) {
      toast.error("Name and code are required");
      return;
    }
    if (needsTargetStructure && !form.target_structure_id) {
      toast.error("Select a target structure for this escalation mode");
      return;
    }
    if (needsTargetDepartment && !form.target_department_id) {
      toast.error("Select a target department for this escalation mode");
      return;
    }
    const hasReopenValue = Boolean(form.reopen_after_value?.trim());
    const hasReopenUnit = Boolean(form.reopen_after_unit);
    if (hasReopenValue !== hasReopenUnit) {
      toast.error("Set both reopen waiting value and unit, or clear both");
      return;
    }

    const payload = {
      ...formStateToPayload(form),
      sort_order: editing?.sort_order ?? nextSortOrder,
    };

    try {
      if (editing) {
        await updatePriority({ id: editing.priority_id, data: payload }).unwrap();
        toast.success("Priority updated");
      } else {
        await createPriority(payload).unwrap();
        toast.success("Priority created");
      }
      onClose();
    } catch (e: unknown) {
      toast.error(
        (e as { data?: { message?: string } })?.data?.message || "Save failed"
      );
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-3xl max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {editing ? "Edit priority" : "Create priority"}
            {previewBadge && <PriorityBadge priority={previewBadge} />}
          </DialogTitle>
        </DialogHeader>

        <Tabs defaultValue="basic" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="basic">Basic</TabsTrigger>
            <TabsTrigger value="escalation">Escalation</TabsTrigger>
            <TabsTrigger value="preview">Preview</TabsTrigger>
          </TabsList>

          <TabsContent value="basic" className="space-y-4 mt-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Name</Label>
                <Input
                  value={form.name}
                  onChange={(e) => patch({ name: e.target.value })}
                  placeholder="e.g. High"
                />
              </div>
              <div className="space-y-2">
                <Label>Code</Label>
                <Input
                  value={form.code}
                  onChange={(e) =>
                    patch({ code: e.target.value.toUpperCase() })
                  }
                  disabled={!!editing}
                  placeholder="e.g. HIGH"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Color</Label>
                <div className="flex gap-2">
                  <Input
                    type="color"
                    value={form.color}
                    onChange={(e) => patch({ color: e.target.value })}
                    className="w-14 h-10 p-1"
                  />
                  <Input
                    value={form.color}
                    onChange={(e) => patch({ color: e.target.value })}
                  />
                </div>
              </div>
              <div className="flex items-center justify-between rounded-md border px-3 py-2">
                <Label htmlFor="is_active">Active</Label>
                <Switch
                  id="is_active"
                  checked={form.is_active}
                  onCheckedChange={(v) => patch({ is_active: v })}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea
                value={form.description}
                onChange={(e) => patch({ description: e.target.value })}
                rows={2}
                placeholder="Optional description for admins"
              />
            </div>
          </TabsContent>

          <TabsContent value="escalation" className="space-y-4 mt-4">
            <div className="space-y-2">
              <Label>Escalation mode</Label>
              <Select
                value={form.escalation_mode}
                onValueChange={(v) =>
                  patch({
                    escalation_mode: v as PriorityFormState["escalation_mode"],
                  })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ESCALATION_MODE_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                {
                  ESCALATION_MODE_OPTIONS.find(
                    (o) => o.value === form.escalation_mode
                  )?.description
                }
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Skip department levels</Label>
                <Input
                  type="number"
                  min={0}
                  value={form.max_department_levels_to_skip}
                  onChange={(e) =>
                    patch({ max_department_levels_to_skip: e.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label>Skip structure levels</Label>
                <Input
                  type="number"
                  min={0}
                  value={form.max_structure_levels_to_skip}
                  onChange={(e) =>
                    patch({ max_structure_levels_to_skip: e.target.value })
                  }
                />
              </div>
            </div>

            {(needsTargetStructure || needsTargetDepartment) && (
              <div className="rounded-md border p-4 space-y-3 bg-muted/20">
                <p className="text-sm font-medium">Escalation targets</p>
                {needsTargetStructure && (
                  <div className="space-y-2">
                    <Label>Target structure</Label>
                    <Select
                      value={form.target_structure_id}
                      onValueChange={(v) =>
                        patch({
                          target_structure_id: v,
                          target_department_id: "",
                        })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select structure" />
                      </SelectTrigger>
                      <SelectContent>
                        {structures.map((s) => (
                          <SelectItem
                            key={s.structure_id}
                            value={s.structure_id!}
                          >
                            {s.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
                {needsTargetDepartment && (
                  <div className="space-y-2">
                    <Label>Target department</Label>
                    <Select
                      value={form.target_department_id}
                      onValueChange={(v) => patch({ target_department_id: v })}
                      disabled={!form.target_structure_id}
                    >
                      <SelectTrigger>
                        <SelectValue
                          placeholder={
                            form.target_structure_id
                              ? "Select department"
                              : "Select structure first"
                          }
                        />
                      </SelectTrigger>
                      <SelectContent>
                        {targetDepartments.map((d) => (
                          <SelectItem
                            key={d.department_id}
                            value={d.department_id}
                          >
                            {d.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>
            )}

            <div className="rounded-md border p-4 space-y-3">
              <p className="text-sm font-medium">SLA & auto-escalation</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>SLA (hours)</Label>
                  <Input
                    type="number"
                    min={1}
                    value={form.sla_hours}
                    onChange={(e) => patch({ sla_hours: e.target.value })}
                    placeholder="e.g. 24"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Auto-escalate after (hours)</Label>
                  <Input
                    type="number"
                    min={1}
                    value={form.auto_escalate_after_hours}
                    onChange={(e) =>
                      patch({ auto_escalate_after_hours: e.target.value })
                    }
                    disabled={!form.auto_escalate_enabled}
                  />
                </div>
              </div>
              <div className="flex items-center justify-between">
                <Label htmlFor="auto_escalate">Enable auto-escalation</Label>
                <Switch
                  id="auto_escalate"
                  checked={form.auto_escalate_enabled}
                  onCheckedChange={(v) => patch({ auto_escalate_enabled: v })}
                />
              </div>
            </div>

            <div className="rounded-md border p-4 space-y-3">
              <p className="text-sm font-medium">Resolution rules</p>
              <div className="flex items-center justify-between gap-4">
                <Label htmlFor="req_close" className="text-sm font-normal">
                  Require approval before close
                </Label>
                <Switch
                  id="req_close"
                  checked={form.require_approval_before_close}
                  onCheckedChange={(v) =>
                    patch({ require_approval_before_close: v })
                  }
                />
              </div>
              <div className="flex items-center justify-between gap-4">
                <Label htmlFor="req_top" className="text-sm font-normal">
                  Require top department review
                </Label>
                <Switch
                  id="req_top"
                  checked={form.require_top_department_review}
                  onCheckedChange={(v) =>
                    patch({ require_top_department_review: v })
                  }
                />
              </div>
              <div className="flex items-center justify-between gap-4">
                <Label htmlFor="req_admin" className="text-sm font-normal">
                  Require structure admin approval
                </Label>
                <Switch
                  id="req_admin"
                  checked={form.require_structure_admin_approval}
                  onCheckedChange={(v) =>
                    patch({ require_structure_admin_approval: v })
                  }
                />
              </div>
            </div>

            <div className="rounded-md border p-4 space-y-3">
              <p className="text-sm font-medium">Reopen waiting period</p>
              <p className="text-xs text-muted-foreground">
                Minimum time after a complaint is closed (or resolved) before the
                creator can reopen it. Leave empty to allow immediate reopen.
              </p>
              <div className="space-y-2">
                <Label>Quick presets</Label>
                <Select
                  value={
                    REOPEN_WINDOW_PRESETS.find(
                      (p) =>
                        String(p.reopen_after_value) === form.reopen_after_value &&
                        p.reopen_after_unit === form.reopen_after_unit
                    )?.value || "__custom__"
                  }
                  onValueChange={(v) => {
                    if (v === "__none__") {
                      patch({ reopen_after_value: "", reopen_after_unit: "" });
                      return;
                    }
                    if (v === "__custom__") return;
                    const preset = REOPEN_WINDOW_PRESETS.find((p) => p.value === v);
                    if (preset) {
                      patch({
                        reopen_after_value: String(preset.reopen_after_value),
                        reopen_after_unit: preset.reopen_after_unit,
                      });
                    }
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Choose preset or custom" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none__">No waiting period</SelectItem>
                    {REOPEN_WINDOW_PRESETS.map((p) => (
                      <SelectItem key={p.value} value={p.value}>
                        {p.label}
                      </SelectItem>
                    ))}
                    <SelectItem value="__custom__">Custom</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Wait duration</Label>
                  <Input
                    type="number"
                    min={1}
                    value={form.reopen_after_value}
                    onChange={(e) => patch({ reopen_after_value: e.target.value })}
                    placeholder="e.g. 24"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Unit</Label>
                  <Select
                    value={form.reopen_after_unit || "__none__"}
                    onValueChange={(v) =>
                      patch({
                        reopen_after_unit:
                          v === "__none__" ? "" : (v as PriorityFormState["reopen_after_unit"]),
                      })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Unit" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__none__">—</SelectItem>
                      {REOPEN_AFTER_UNIT_OPTIONS.map((u) => (
                        <SelectItem key={u.value} value={u.value}>
                          {u.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              {form.reopen_after_value && form.reopen_after_unit && (
                <p className="text-xs text-muted-foreground">
                  Creators must wait{" "}
                  <span className="font-medium">
                    {formatReopenWindow(
                      Number(form.reopen_after_value),
                      form.reopen_after_unit
                    )}
                  </span>{" "}
                  after closure before reopening.
                </p>
              )}
            </div>
          </TabsContent>

          <TabsContent value="preview" className="space-y-4 mt-4">
            <p className="text-sm text-muted-foreground">
              Simulate how a complaint would escalate from a starting department using
              the current form settings (saved or unsaved).
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Preview structure</Label>
                <Select
                  value={previewStructureId}
                  onValueChange={(v) => {
                    setPreviewStructureId(v);
                    setPreviewDepartmentId("");
                    setPreviewData(null);
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Structure" />
                  </SelectTrigger>
                  <SelectContent>
                    {structures.map((s) => (
                      <SelectItem key={s.structure_id} value={s.structure_id!}>
                        {s.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Preview department</Label>
                <Select
                  value={previewDepartmentId}
                  onValueChange={(v) => {
                    setPreviewDepartmentId(v);
                    setPreviewData(null);
                  }}
                  disabled={!previewStructureId}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Department" />
                  </SelectTrigger>
                  <SelectContent>
                    {previewDepartments.map((d) => (
                      <SelectItem key={d.department_id} value={d.department_id}>
                        {d.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={runPreview}
              disabled={previewing}
            >
              {previewing ? "Simulating…" : "Run preview"}
            </Button>
            <EscalationFlowPreview data={previewData} isLoading={previewing} />
          </TabsContent>
        </Tabs>

        <DialogFooter className="mt-4">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={save} disabled={creating || updating}>
            {editing ? "Update" : "Create"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

