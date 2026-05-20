"use client";

import {
  Dialog,
  DialogContent,
} from "@/components/ui/dialog";
import { EscalationPreview } from "../panels/EscalationPreview";

interface EscalateIssueModalProps {
  issueId: string;
  isOpen: boolean;
  onClose: () => void;
  fromLabel?: string;
  toLabel?: string;
}

/** @deprecated Prefer side panel via IssueDetail action flow */
export function EscalateIssueModal({
  issueId,
  isOpen,
  onClose,
  fromLabel,
  toLabel,
}: EscalateIssueModalProps) {
  if (!isOpen) return null;
  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md p-0 overflow-hidden min-h-[420px]">
        <div className="relative min-h-[420px]">
          <EscalationPreview
            issueId={issueId}
            fromLabel={fromLabel}
            toLabel={toLabel}
            onClose={onClose}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}
