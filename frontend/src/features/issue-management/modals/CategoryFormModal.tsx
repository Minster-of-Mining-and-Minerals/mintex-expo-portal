"use client";

import { useEffect, useState } from "react";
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
  useCreateIssueCategoryMutation,
  useUpdateIssueCategoryMutation,
} from "@/redux/api/issueCategoryApi";
import type { IssueCategory } from "@/redux/types/issue";

interface CategoryFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  editing: IssueCategory | null;
  nextSortOrder?: number;
}

type FormState = {
  name: string;
  code: string;
  description: string;
  is_active: boolean;
};

const emptyForm = (): FormState => ({
  name: "",
  code: "",
  description: "",
  is_active: true,
});

export function CategoryFormModal({
  isOpen,
  onClose,
  editing,
  nextSortOrder = 0,
}: CategoryFormModalProps) {
  const [form, setForm] = useState<FormState>(emptyForm());
  const [createCategory, { isLoading: creating }] =
    useCreateIssueCategoryMutation();
  const [updateCategory, { isLoading: updating }] =
    useUpdateIssueCategoryMutation();

  useEffect(() => {
    if (!isOpen) return;
    if (editing) {
      setForm({
        name: editing.name,
        code: editing.code,
        description: editing.description || "",
        is_active: editing.is_active,
      });
    } else {
      setForm(emptyForm());
    }
  }, [isOpen, editing]);

  const patch = (partial: Partial<FormState>) =>
    setForm((prev) => ({ ...prev, ...partial }));

  const save = async () => {
    if (!form.name.trim() || !form.code.trim()) {
      toast.error("Name and code are required");
      return;
    }
    const payload = {
      name: form.name.trim(),
      code: form.code.trim().toUpperCase().replace(/\s+/g, "_"),
      description: form.description.trim() || undefined,
      is_active: form.is_active,
    };
    try {
      if (editing) {
        await updateCategory({ id: editing.issue_category_id, data: payload }).unwrap();
        toast.success("Category updated");
      } else {
        await createCategory({
          ...payload,
          sort_order: nextSortOrder,
        }).unwrap();
        toast.success("Category created");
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
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>
            {editing ? "Edit complaint category" : "Add complaint category"}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <Label>Name</Label>
            <Input
              value={form.name}
              onChange={(e) => patch({ name: e.target.value })}
              placeholder="e.g. Technical Support"
            />
          </div>
          <div className="space-y-2">
            <Label>Code</Label>
            <Input
              value={form.code}
              onChange={(e) => patch({ code: e.target.value })}
              placeholder="e.g. TECHNICAL_SUPPORT"
              className="font-mono text-sm"
            />
          </div>
          <div className="space-y-2">
            <Label>Description (optional)</Label>
            <Textarea
              value={form.description}
              onChange={(e) => patch({ description: e.target.value })}
              rows={2}
            />
          </div>
          {editing && (
            <div className="flex items-center justify-between gap-3">
              <Label htmlFor="category-active">Active</Label>
              <Switch
                id="category-active"
                checked={form.is_active}
                onCheckedChange={(checked) => patch({ is_active: checked })}
              />
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={save} disabled={creating || updating}>
            {creating || updating ? "Saving…" : "Save"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
