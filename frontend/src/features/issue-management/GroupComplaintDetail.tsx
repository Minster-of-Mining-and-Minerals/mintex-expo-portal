"use client";

import { useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useRouter } from "@/i18n/navigation";
import {
  useGetGroupComplaintByIdQuery,
  useResolveGroupComplaintMutation,
  useUpdateGroupComplaintStatusMutation,
} from "@/redux/api/groupComplaintApi";
import { IssueDetailOverview } from "./components/IssueDetailOverview";
import { IssueStatusBadge } from "./components/IssueStatusBadge";
import { FileUploadField } from "@/components/common/FileUploadField";
import { IssueSidePanelShell } from "./components/IssueSidePanelShell";
import type { IssueStatus } from "@/redux/types/issue";
import { cn } from "@/lib/utils";

const panelTextareaClass =
  "w-full min-h-[5rem] rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs transition-[color,box-shadow] outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]";

interface GroupComplaintDetailProps {
  issueId: string;
}

function GroupResolvePanel({
  issueId,
  onClose,
}: {
  issueId: string;
  onClose?: () => void;
}) {
  const [actionTaken, setActionTaken] = useState("");
  const [note, setNote] = useState("");
  const [attachmentIds, setAttachmentIds] = useState<string[]>([]);
  const [resolve, { isLoading }] = useResolveGroupComplaintMutation();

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
      toast.success("Group complaint resolved");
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
      title="Resolve group complaint"
      subtitle="Resolution is final for group complaints"
      onClose={onClose}
    >
      <div className="space-y-2">
        <Label>Action taken</Label>
        <textarea
          className={cn(panelTextareaClass, "min-h-28")}
          value={actionTaken}
          onChange={(e) => setActionTaken(e.target.value)}
        />
      </div>
      <div className="space-y-2">
        <Label>Note (optional)</Label>
        <textarea
          className={panelTextareaClass}
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </div>
      <FileUploadField
        id={`group-resolve-${issueId}`}
        label="Attachments"
        value={attachmentIds}
        onChange={setAttachmentIds}
      />
      <Button className="w-full" onClick={handleSubmit} disabled={isLoading}>
        {isLoading ? "Saving…" : "Mark resolved"}
      </Button>
    </IssueSidePanelShell>
  );
}

export function GroupComplaintDetail({ issueId }: GroupComplaintDetailProps) {
  const router = useRouter();
  const { data: issue, isLoading, isError } = useGetGroupComplaintByIdQuery(issueId);
  const [updateStatus, { isLoading: updatingStatus }] =
    useUpdateGroupComplaintStatusMutation();
  const [showResolve, setShowResolve] = useState(false);
  const [statusDraft, setStatusDraft] = useState<"OPEN" | "IN_PROGRESS">("OPEN");

  useEffect(() => {
    if (issue && ["OPEN", "IN_PROGRESS"].includes(issue.status)) {
      setStatusDraft(issue.status as "OPEN" | "IN_PROGRESS");
    }
  }, [issue?.issue_id, issue?.status]);

  if (isLoading) {
    return <p className="text-sm text-muted-foreground">Loading…</p>;
  }

  if (isError || !issue) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" size="sm" onClick={() => router.push("/complaints/group")}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>
        <p className="text-destructive">Group complaint not found.</p>
      </div>
    );
  }

  const canUpdateStatus = !["RESOLVED", "CLOSED"].includes(issue.status);
  const canResolve = !["RESOLVED", "CLOSED"].includes(issue.status);

  const handleStatusUpdate = async () => {
    try {
      await updateStatus({
        id: issueId,
        status: statusDraft,
      }).unwrap();
      toast.success("Status updated");
    } catch (e: unknown) {
      toast.error(
        (e as { data?: { message?: string } })?.data?.message ||
          "Failed to update status"
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="ghost" size="sm" onClick={() => router.push("/complaints/group")}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Group complaints
        </Button>
        <IssueStatusBadge status={issue.status as IssueStatus} />
      </div>

      <h1 className="text-xl font-bold">{issue.title}</h1>

      <IssueDetailOverview issue={issue} />

      {issue.resolutions && issue.resolutions.length > 0 && (
        <div className="rounded-lg border p-4 space-y-3">
          <h3 className="font-semibold text-green-800">Resolution</h3>
          {issue.resolutions.map((res) => (
            <div key={res.resolution_id} className="text-sm space-y-1">
              <p>{res.action_taken}</p>
              {res.note && (
                <p className="text-muted-foreground">{res.note}</p>
              )}
              <p className="text-xs text-muted-foreground">
                {new Date(res.resolved_at).toLocaleString()}
                {res.resolvedBy?.full_name
                  ? ` · ${res.resolvedBy.full_name}`
                  : ""}
              </p>
            </div>
          ))}
        </div>
      )}

      {canUpdateStatus && (
        <div className="rounded-lg border p-4 flex flex-wrap items-end gap-4">
          <div className="space-y-2 min-w-[200px]">
            <Label>Update status</Label>
            <Select
              value={statusDraft}
              onValueChange={(v) =>
                setStatusDraft(v as "OPEN" | "IN_PROGRESS")
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="OPEN">Open</SelectItem>
                <SelectItem value="IN_PROGRESS">In progress</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button onClick={handleStatusUpdate} disabled={updatingStatus}>
            Save status
          </Button>
        </div>
      )}

      {canResolve && (
        <div>
          {!showResolve ? (
            <Button onClick={() => setShowResolve(true)}>Resolve complaint</Button>
          ) : (
            <div className="max-w-lg border rounded-lg overflow-hidden">
              <GroupResolvePanel
                issueId={issueId}
                onClose={() => setShowResolve(false)}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
