"use client";

import {
  Dialog,
  DialogContent,
} from "@/components/ui/dialog";
import { ResolutionPreview } from "../panels/ResolutionPreview";

interface ResolveIssueModalProps {
  issueId: string;
  isOpen: boolean;
  onClose: () => void;
}

/** @deprecated Prefer side panel via IssueDetail action flow */
export function ResolveIssueModal({
  issueId,
  isOpen,
  onClose,
}: ResolveIssueModalProps) {
  if (!isOpen) return null;
  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md p-0 overflow-hidden min-h-[420px]">
        <div className="relative min-h-[420px]">
          <ResolutionPreview issueId={issueId} onClose={onClose} />
        </div>
      </DialogContent>
    </Dialog>
  );
}
