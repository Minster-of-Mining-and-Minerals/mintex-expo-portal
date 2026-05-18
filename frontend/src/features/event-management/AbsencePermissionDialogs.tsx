"use client";

import React, { useEffect, useState } from "react";
import { format } from "date-fns";
import {
  useGetAbsencePermissionCategoriesQuery,
  useGrantParticipantAbsencePermissionMutation,
} from "@/redux/api/absencePermissionApi";
import type { EventParticipant } from "@/redux/types/event";
import { Button } from "@/components/ui/button";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";

interface GrantAbsencePermissionDialogProps {
  participant: EventParticipant | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function GrantAbsencePermissionDialog({
  participant,
  open,
  onOpenChange,
}: GrantAbsencePermissionDialogProps) {
  const { data: categories = [] } = useGetAbsencePermissionCategoriesQuery(
    undefined,
    { skip: !open }
  );
  const [grant, { isLoading }] = useGrantParticipantAbsencePermissionMutation();
  const [categoryId, setCategoryId] = useState("");
  const [description, setDescription] = useState("");

  useEffect(() => {
    if (!participant || !open) return;
    setCategoryId(participant.absence_permission?.category_id ?? "");
    setDescription(participant.absence_permission?.description ?? "");
  }, [participant, open]);

  const handleSave = async () => {
    if (!participant || !categoryId || !description.trim()) {
      toast.error("Select a category and provide a description");
      return;
    }
    try {
      await grant({
        participantId: participant.participant_id,
        category_id: categoryId,
        description: description.trim(),
      }).unwrap();
      toast.success(
        participant.is_absence_permitted
          ? "Absence permission updated"
          : "Absence permission granted"
      );
      onOpenChange(false);
    } catch (error: unknown) {
      const err = error as { data?: { message?: string } };
      toast.error(err?.data?.message || "Failed to save absence permission");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {participant?.is_absence_permitted
              ? "Update absence permission"
              : "Grant absence permission"}
          </DialogTitle>
        </DialogHeader>
        {participant && (
          <div className="space-y-4 py-2">
            <p className="text-sm text-gray-600">
              <span className="font-medium">Participant:</span>{" "}
              {participant.user?.full_name}
            </p>
            <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-md px-3 py-2">
              Attendance status will remain ABSENT.
            </p>
            <div className="space-y-2">
              <Label>Permission category</Label>
              <Select value={categoryId} onValueChange={setCategoryId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((cat) => (
                    <SelectItem key={cat.category_id} value={cat.category_id}>
                      {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Description / reason</Label>
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Explain why this absence is permitted..."
                rows={4}
              />
            </div>
          </div>
        )}
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleSave}
            disabled={isLoading}
            className="bg-[#094C81] hover:bg-[#073a63]"
          >
            {isLoading ? "Saving…" : "Save"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

interface ViewAbsencePermissionDialogProps {
  participant: EventParticipant | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  canEdit?: boolean;
  onEdit?: () => void;
}

export function ViewAbsencePermissionDialog({
  participant,
  open,
  onOpenChange,
  canEdit,
  onEdit,
}: ViewAbsencePermissionDialogProps) {
  const perm = participant?.absence_permission;
  if (!perm) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Absence permission details</DialogTitle>
        </DialogHeader>
        <div className="space-y-3 py-2 text-sm">
          <p>
            <span className="font-medium text-gray-700">Participant:</span>{" "}
            {participant?.user?.full_name}
          </p>
          <p>
            <span className="font-medium text-gray-700">Category:</span>{" "}
            {perm.category?.name ?? "—"}
          </p>
          <p>
            <span className="font-medium text-gray-700">Reason:</span>{" "}
            {perm.description}
          </p>
          <p>
            <span className="font-medium text-gray-700">Granted by:</span>{" "}
            {perm.granter?.full_name ?? "—"}
          </p>
          <p>
            <span className="font-medium text-gray-700">Granted at:</span>{" "}
            {perm.granted_at
              ? format(new Date(perm.granted_at), "PPp")
              : "—"}
          </p>
          <p className="text-xs text-gray-500">
            Attendance status remains ABSENT.
          </p>
        </div>
        <DialogFooter>
          {canEdit && onEdit && (
            <Button type="button" variant="outline" onClick={onEdit}>
              Edit
            </Button>
          )}
          <Button type="button" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
