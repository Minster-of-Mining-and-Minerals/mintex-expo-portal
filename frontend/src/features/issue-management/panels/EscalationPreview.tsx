"use client";

import { useState } from "react";
import { toast } from "sonner";
import { FileUploadField } from "@/components/common/FileUploadField";
import { useEscalateIssueMutation } from "@/redux/api/issueApi";
import { IssueSidePanelShell } from "../components/IssueSidePanelShell";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

const panelTextareaClass =
  "w-full min-h-[5rem] rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs transition-[color,box-shadow] outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]";

interface EscalationPreviewProps {
  issueId: string;
  fromLabel?: string;
  toLabel?: string;
  onClose?: () => void;
}

export function EscalationPreview({
  issueId,
  fromLabel,
  toLabel,
  onClose,
}: EscalationPreviewProps) {
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const [attachmentIds, setAttachmentIds] = useState<string[]>([]);
  const [escalate, { isLoading }] = useEscalateIssueMutation();

  const pathSubtitle =
    fromLabel && toLabel
      ? `${fromLabel} → ${toLabel}`
      : fromLabel
        ? `From ${fromLabel}`
        : "Escalate to the next level";

  const handleSubmit = async () => {
    if (!reason.trim()) {
      toast.error("Please provide an escalation reason.");
      return;
    }
    try {
      await escalate({
        id: issueId,
        escalation_reason: reason,
        note: note || undefined,
        attachment_ids: attachmentIds.length ? attachmentIds : undefined,
      }).unwrap();
      toast.success("Complaint escalated");
      setReason("");
      setNote("");
      setAttachmentIds([]);
      onClose?.();
    } catch (e: unknown) {
      toast.error(
        (e as { data?: { message?: string } })?.data?.message ||
          "Failed to escalate complaint"
      );
    }
  };

  return (
    <IssueSidePanelShell
      title="Escalate complaint"
      subtitle={pathSubtitle}
      onClose={onClose}
    >
      <div className="space-y-2">
        <Label>Escalation reason</Label>
        <textarea
          className={cn(panelTextareaClass, "min-h-28")}
          placeholder="Explain why this complaint needs escalation"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
      </div>
      <div className="space-y-2">
        <Label>Note (optional)</Label>
        <textarea
          className={panelTextareaClass}
          placeholder="Additional context"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </div>
      <FileUploadField
        className="flex flex-col gap-1"
        id={`escalation-attachments-${issueId}`}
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
