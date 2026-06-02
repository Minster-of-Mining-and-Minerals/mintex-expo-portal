"use client";

import { useState } from "react";
import { toast } from "sonner";
import { FileUploadField } from "@/components/common/FileUploadField";
import { useResolveIssueMutation } from "@/redux/api/issueApi";
import { IssueSidePanelShell } from "../components/IssueSidePanelShell";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

const panelTextareaClass =
  "w-full min-h-[5rem] rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs transition-[color,box-shadow] outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]";

interface ResolutionPreviewProps {
  issueId: string;
  onClose?: () => void;
}

export function ResolutionPreview({ issueId, onClose }: ResolutionPreviewProps) {
  const [actionTaken, setActionTaken] = useState("");
  const [note, setNote] = useState("");
  const [attachmentIds, setAttachmentIds] = useState<string[]>([]);
  const [resolve, { isLoading }] = useResolveIssueMutation();

  const handleSubmit = async () => {
    if (!actionTaken.trim()) {
      toast.error("Please describe the action taken.");
      return;
    }
    try {
      await resolve({
        id: issueId,
        action_taken: actionTaken,
        note: note || undefined,
        attachment_ids: attachmentIds.length ? attachmentIds : undefined,
      }).unwrap();
      toast.success("Complaint resolved — awaiting creator review");
      setActionTaken("");
      setNote("");
      setAttachmentIds([]);
      onClose?.();
    } catch (e: unknown) {
      toast.error(
        (e as { data?: { message?: string } })?.data?.message ||
          "Failed to resolve complaint"
      );
    }
  };

  return (
    <IssueSidePanelShell
      title="Resolve complaint"
      subtitle="Document how this complaint was resolved"
      onClose={onClose}
    >
      <div className="space-y-2">
        <Label>Action taken</Label>
        <textarea
          className={cn(panelTextareaClass, "min-h-28")}
          placeholder="Explain how this complaint was resolved"
          value={actionTaken}
          onChange={(e) => setActionTaken(e.target.value)}
        />
      </div>
      <div className="space-y-2">
        <Label>Note (optional)</Label>
        <textarea
          className={panelTextareaClass}
          placeholder="Additional notes"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </div>
      <FileUploadField
        className="flex flex-col gap-1"
        id={`resolution-attachments-${issueId}`}
        label="Upload files"
        value={attachmentIds}
        onChange={setAttachmentIds}
        accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.csv,video/*,audio/*"
        multiple
        labelClass="text-sm font-medium"
      />
      <div className="w-full flex justify-end gap-3 mt-2 pb-4">
        <Button type="button" variant="outline" onClick={onClose} disabled={isLoading}>
          Cancel
        </Button>
        <Button type="button" onClick={handleSubmit} disabled={isLoading}>
          {isLoading ? "Submitting…" : "Confirm"}
        </Button>
      </div>
    </IssueSidePanelShell>
  );
}
