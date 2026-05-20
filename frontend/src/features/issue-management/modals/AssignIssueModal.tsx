"use client";

import {
  Dialog,
  DialogContent,
} from "@/components/ui/dialog";
import { AssignPreview } from "../panels/AssignPreview";

interface AssignIssueModalProps {
  issueId: string;
  structureId: string;
  currentDepartmentId: string;
  currentDepartmentName?: string;
  isOpen: boolean;
  onClose: () => void;
}

/** @deprecated Prefer side panel via IssueDetail action flow */
export function AssignIssueModal({
  issueId,
  structureId,
  currentDepartmentId,
  currentDepartmentName,
  isOpen,
  onClose,
}: AssignIssueModalProps) {
  if (!isOpen) return null;
  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md p-0 overflow-hidden min-h-[420px]">
        <div className="relative min-h-[420px]">
          <AssignPreview
            issueId={issueId}
            structureId={structureId}
            currentDepartmentId={currentDepartmentId}
            currentDepartmentName={currentDepartmentName}
            onClose={onClose}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}
