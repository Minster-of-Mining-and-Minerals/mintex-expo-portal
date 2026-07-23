"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  useGetPortalAdminEventsQuery,
  useUpdatePastPortalSubmissionMutation,
  type PastPortalSubmission,
} from "@/redux/api/portalSettingsApi";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
import { ClosureMediaPreview } from "@/features/event-management/ClosureMediaPreview";
import { X } from "lucide-react";

function isoToDateAndTime(iso: string) {
  const date = new Date(iso);
  const pad = (value: number) => String(value).padStart(2, "0");
  return {
    session_date: `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`,
    time: `${pad(date.getHours())}:${pad(date.getMinutes())}`,
  };
}

function isMondayDateString(dateStr: string): boolean {
  const match = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);
  return date.getDay() === 1;
}

type PastPortalSubmissionEditDialogProps = {
  submission: PastPortalSubmission | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function PastPortalSubmissionEditDialog({
  submission,
  open,
  onOpenChange,
}: PastPortalSubmissionEditDialogProps) {
  const { data: eventsData } = useGetPortalAdminEventsQuery(undefined, {
    skip: !open,
  });
  const [updateSubmission, { isLoading }] =
    useUpdatePastPortalSubmissionMutation();

  const [eventId, setEventId] = useState("");
  const [topic, setTopic] = useState("");
  const [presenter, setPresenter] = useState("");
  const [sessionDate, setSessionDate] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [submitterName, setSubmitterName] = useState("");
  const [newFiles, setNewFiles] = useState<File[]>([]);
  const [newReferenceFiles, setNewReferenceFiles] = useState<File[]>([]);
  const [removeAttachmentIds, setRemoveAttachmentIds] = useState<string[]>([]);

  const events = eventsData?.data ?? [];

  useEffect(() => {
    if (!submission || !open) return;

    const startParts = isoToDateAndTime(submission.start_date);
    const endParts = isoToDateAndTime(submission.end_date);

    setEventId(submission.event_id);
    setTopic(submission.topic || "");
    setPresenter(submission.presenter || "");
    setSessionDate(startParts.session_date);
    setStartTime(startParts.time);
    setEndTime(endParts.time);
    setSubmitterName(submission.submitter_name || "");
    setNewFiles([]);
    setNewReferenceFiles([]);
    setRemoveAttachmentIds([]);
  }, [submission, open]);

  const existingAttachments = useMemo(() => {
    if (!submission) return [];
    const items = [...submission.photos];
    if (
      submission.recording &&
      !items.some((item) => item.attachment_id === submission.recording?.attachment_id)
    ) {
      items.unshift(submission.recording);
    }
    return items.filter(
      (item) => !removeAttachmentIds.includes(item.attachment_id)
    );
  }, [submission, removeAttachmentIds]);

  const existingReferenceDocuments = useMemo(() => {
    if (!submission) return [];
    return (submission.reference_documents || []).filter(
      (item) => !removeAttachmentIds.includes(item.attachment_id)
    );
  }, [submission, removeAttachmentIds]);

  const mondayValid = useMemo(() => {
    if (!sessionDate) return null;
    return isMondayDateString(sessionDate);
  }, [sessionDate]);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!submission) return;

    if (!eventId || !topic.trim() || !presenter.trim() || !submitterName.trim()) {
      toast.error("Please complete all required fields.");
      return;
    }
    if (mondayValid === false) {
      toast.error("Session date must be a Monday.");
      return;
    }
    if (existingAttachments.length + newFiles.length < 1) {
      toast.error("At least one attachment must remain.");
      return;
    }

    try {
      await updateSubmission({
        scheduleId: submission.schedule_id,
        event_id: eventId,
        topic: topic.trim(),
        presenter: presenter.trim(),
        session_date: sessionDate,
        start_time: startTime,
        end_time: endTime,
        submitter_name: submitterName.trim(),
        remove_attachment_ids: removeAttachmentIds,
        files: newFiles,
        reference_files: newReferenceFiles,
      }).unwrap();

      toast.success("Submission updated successfully");
      onOpenChange(false);
    } catch (err: unknown) {
      const message =
        (err as { data?: { message?: string } })?.data?.message ||
        "Could not update submission";
      toast.error(message);
    }
  };

  if (!submission) return null;

  const allAttachments = [
    ...(submission.recording ? [submission.recording] : []),
    ...submission.photos,
    ...(submission.reference_documents || []),
  ].filter(
    (item, index, array) =>
      array.findIndex((entry) => entry.attachment_id === item.attachment_id) ===
      index
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Edit past portal submission</DialogTitle>
          <DialogDescription>
            Update session details with the same Golden Monday validation rules.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="edit-event">Event</Label>
            <Select value={eventId} onValueChange={setEventId}>
              <SelectTrigger id="edit-event">
                <SelectValue placeholder="Select an event" />
              </SelectTrigger>
              <SelectContent>
                {events.map((event) => (
                  <SelectItem key={event.event_id} value={event.event_id}>
                    {event.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="edit-topic">Session topic</Label>
            <Textarea
              id="edit-topic"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              rows={2}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="edit-presenter">Presenter</Label>
            <Input
              id="edit-presenter"
              value={presenter}
              onChange={(e) => setPresenter(e.target.value)}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="edit-session-date">Session date</Label>
              <Input
                id="edit-session-date"
                type="date"
                value={sessionDate}
                onChange={(e) => setSessionDate(e.target.value)}
              />
              {sessionDate && mondayValid === false && (
                <p className="text-xs text-destructive">
                  Session date must be a Monday.
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-start-time">Start time</Label>
              <Input
                id="edit-start-time"
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-end-time">End time</Label>
              <Input
                id="edit-end-time"
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="edit-submitter">Submitter name</Label>
            <Input
              id="edit-submitter"
              value={submitterName}
              onChange={(e) => setSubmitterName(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label>Current attachments</Label>
            {allAttachments.length === 0 ? (
              <p className="text-sm text-slate-500">No attachments.</p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {allAttachments.map((attachment) => {
                  const markedForRemoval = removeAttachmentIds.includes(
                    attachment.attachment_id
                  );
                  return (
                    <div
                      key={attachment.attachment_id}
                      className={`relative rounded-lg border p-2 ${
                        markedForRemoval ? "opacity-50" : ""
                      }`}
                    >
                      <ClosureMediaPreview
                        fileName={attachment.file_name}
                        filePath={attachment.file_path}
                        compact
                      />
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="absolute right-1 top-1 h-7 w-7"
                        onClick={() =>
                          setRemoveAttachmentIds((current) =>
                            markedForRemoval
                              ? current.filter(
                                  (id) => id !== attachment.attachment_id
                                )
                              : [...current, attachment.attachment_id]
                          )
                        }
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="edit-files">Add photos or videos</Label>
            <Input
              id="edit-files"
              type="file"
              accept="image/*,video/*"
              multiple
              onChange={(e) => setNewFiles(Array.from(e.target.files || []))}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="edit-reference-files">
              Add reference documents (optional)
            </Label>
            <Input
              id="edit-reference-files"
              type="file"
              accept=".pdf,.ppt,.pptx,.doc,.docx,.xls,.xlsx,.odt,.odp,.ods,.txt,.rtf,.csv,.zip,.rar,.7z,image/*,video/*,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              multiple
              onChange={(e) =>
                setNewReferenceFiles(Array.from(e.target.files || []))
              }
            />
            {existingReferenceDocuments.length > 0 && (
              <p className="text-xs text-slate-500">
                {existingReferenceDocuments.length} reference document(s) kept.
              </p>
            )}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? "Saving..." : "Save changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
