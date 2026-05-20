"use client";

import { useState } from "react";
import { toast } from "sonner";
import { useAssignIssueMutation } from "@/redux/api/issueApi";
import { DepartmentTreeSelect } from "../components/DepartmentTreeSelect";
import { IssueSidePanelShell } from "../components/IssueSidePanelShell";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

const panelTextareaClass =
  "w-full min-h-[5rem] rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs transition-[color,box-shadow] outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]";

interface AssignPreviewProps {
  issueId: string;
  structureId: string;
  currentDepartmentId: string;
  currentDepartmentName?: string;
  onClose?: () => void;
}

export function AssignPreview({
  issueId,
  structureId,
  currentDepartmentId,
  currentDepartmentName,
  onClose,
}: AssignPreviewProps) {
  const [toDepartmentId, setToDepartmentId] = useState("");
  const [note, setNote] = useState("");
  const [assign, { isLoading }] = useAssignIssueMutation();

  const handleSubmit = async () => {
    if (!toDepartmentId) {
      toast.error("Select a child department");
      return;
    }
    try {
      await assign({
        id: issueId,
        to_department_id: toDepartmentId,
        note: note || undefined,
      }).unwrap();
      toast.success("Issue assigned to department");
      setToDepartmentId("");
      setNote("");
      onClose?.();
    } catch (e: unknown) {
      toast.error(
        (e as { data?: { message?: string } })?.data?.message ||
          "Assignment failed"
      );
    }
  };

  return (
    <IssueSidePanelShell
      title="Assign issue"
      subtitle={
        currentDepartmentName
          ? `Assign from ${currentDepartmentName} to a child department`
          : "Assign to a child department"
      }
      onClose={onClose}
    >
      <div className="space-y-2">
        <Label>Target department</Label>
        <DepartmentTreeSelect
          structureId={structureId}
          parentDepartmentId={currentDepartmentId}
          value={toDepartmentId}
          onChange={setToDepartmentId}
        />
      </div>
      <div className="space-y-2">
        <Label>Note (optional)</Label>
        <textarea
          className={panelTextareaClass}
          placeholder="Add a note for the assignee"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </div>
      <div className="w-full flex justify-end gap-3 mt-2 pb-4">
        <Button type="button" variant="outline" onClick={onClose} disabled={isLoading}>
          Cancel
        </Button>
        <Button
          type="button"
          onClick={handleSubmit}
          disabled={isLoading || !toDepartmentId}
        >
          {isLoading ? "Assigning…" : "Confirm"}
        </Button>
      </div>
    </IssueSidePanelShell>
  );
}
