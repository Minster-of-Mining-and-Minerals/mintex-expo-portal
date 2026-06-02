"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2, X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import {
  useCreateReportingGuidelineMutation,
  useUpdateReportingGuidelineMutation,
} from "@/redux/api/issueReportingGuidelineApi";
import type {
  GuidelineItem,
  IssueReportingGuideline,
} from "@/redux/types/issueReportingGuideline";

const emptyItem = (): GuidelineItem => ({ text: "", sub: [] });

interface ReportingGuidelineFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editing: IssueReportingGuideline | null;
  nextSortOrder: number;
}

export function ReportingGuidelineFormModal({
  open,
  onOpenChange,
  editing,
  nextSortOrder,
}: ReportingGuidelineFormModalProps) {
  const [title, setTitle] = useState("");
  const [intro, setIntro] = useState("");
  const [items, setItems] = useState<GuidelineItem[]>([emptyItem()]);
  const [isActive, setIsActive] = useState(true);

  const [create, { isLoading: creating }] =
    useCreateReportingGuidelineMutation();
  const [update, { isLoading: updating }] =
    useUpdateReportingGuidelineMutation();

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setTitle(editing.section);
      setIntro(editing.intro ?? "");
      setItems(
        editing.items?.length ? editing.items.map((i) => ({ ...i })) : [emptyItem()]
      );
      setIsActive(editing.is_active);
    } else {
      setTitle("");
      setIntro("Follow these points to help us resolve your complaint faster.");
      setItems([emptyItem()]);
      setIsActive(true);
    }
  }, [open, editing]);

  const updateItem = (index: number, patch: Partial<GuidelineItem>) => {
    setItems((prev) =>
      prev.map((item, i) => (i === index ? { ...item, ...patch } : item))
    );
  };

  const updateSub = (itemIndex: number, subIndex: number, value: string) => {
    setItems((prev) =>
      prev.map((item, i) => {
        if (i !== itemIndex) return item;
        const sub = [...(item.sub ?? [])];
        sub[subIndex] = value;
        return { ...item, sub };
      })
    );
  };

  const addSub = (itemIndex: number) => {
    setItems((prev) =>
      prev.map((item, i) =>
        i === itemIndex ? { ...item, sub: [...(item.sub ?? []), ""] } : item
      )
    );
  };

  const removeSub = (itemIndex: number, subIndex: number) => {
    setItems((prev) =>
      prev.map((item, i) => {
        if (i !== itemIndex) return item;
        const sub = (item.sub ?? []).filter((_, si) => si !== subIndex);
        return { ...item, sub: sub.length ? sub : undefined };
      })
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = items
      .map((item) => ({
        text: item.text.trim(),
        sub: item.sub?.map((s) => s.trim()).filter(Boolean),
      }))
      .filter((item) => item.text);

    if (!title.trim()) {
      toast.error("Section title is required");
      return;
    }
    if (!cleaned.length) {
      toast.error("Add at least one guideline item");
      return;
    }

    const payload = {
      title: title.trim(),
      intro: intro.trim() || undefined,
      items: cleaned.map((item) => ({
        text: item.text,
        ...(item.sub?.length ? { sub: item.sub } : {}),
      })),
      is_active: isActive,
    };

    try {
      if (editing) {
        await update({
          id: editing.guideline_id,
          body: payload,
        }).unwrap();
        toast.success("Guideline updated");
      } else {
        await create({
          ...payload,
          sort_order: nextSortOrder,
        }).unwrap();
        toast.success("Guideline created");
      }
      onOpenChange(false);
    } catch (err: unknown) {
      toast.error(
        (err as { data?: { message?: string } })?.data?.message ||
          "Save failed"
      );
    }
  };

  const busy = creating || updating;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {editing ? "Edit reporting guideline" : "Add reporting guideline"}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>Section title</Label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Complaint reporting guidelines"
            />
          </div>
          <div className="space-y-2">
            <Label>Intro text (optional)</Label>
            <Textarea
              value={intro}
              onChange={(e) => setIntro(e.target.value)}
              rows={2}
              placeholder="Shown below the section title on the raise-complaint form"
            />
          </div>
          <div className="flex items-center gap-2">
            <Switch checked={isActive} onCheckedChange={setIsActive} id="active" />
            <Label htmlFor="active">Active (visible when raising complaints)</Label>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label>Guideline items</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setItems((p) => [...p, emptyItem()])}
              >
                <Plus className="h-4 w-4 mr-1" /> Add item
              </Button>
            </div>
            {items.map((item, index) => (
              <div
                key={index}
                className="rounded-lg border border-border p-3 space-y-2 bg-muted/20"
              >
                <div className="flex gap-2">
                  <Input
                    value={item.text}
                    onChange={(e) => updateItem(index, { text: e.target.value })}
                    placeholder="Guideline text"
                    className="flex-1"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() =>
                      setItems((p) => p.filter((_, i) => i !== index))
                    }
                    disabled={items.length <= 1}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
                {(item.sub ?? []).map((sub, subIndex) => (
                  <div key={subIndex} className="flex gap-2 pl-4">
                    <Input
                      value={sub}
                      onChange={(e) => updateSub(index, subIndex, e.target.value)}
                      placeholder="Sub-bullet"
                      className="flex-1 text-sm"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => removeSub(index, subIndex)}
                    >
                      <X className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                ))}
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="text-xs h-7"
                  onClick={() => addSub(index)}
                >
                  <Plus className="h-3 w-3 mr-1" /> Sub-bullet
                </Button>
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={busy}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? "Saving…" : editing ? "Update" : "Create"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
