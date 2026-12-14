"use client";

import { confirmDialog } from "@/components/common/confirm-dialog";
import React, { useState } from "react";
import {
  useGetSessionClosureQuery,
  useUploadSessionRecordingMutation,
  useUploadSessionPhotosMutation,
  useUploadReferenceDocumentsMutation,
  useFinalizeSessionClosureMutation,
} from "@/redux/api/sessionClosureApi";
import { useAuth } from "@/hooks/use-auth";
import { FileUploadField } from "@/components/common/FileUploadField";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import {
  CheckCircle2,
  Circle,
  Lock,
  Video,
  ImageIcon,
  AlertCircle,
  FileText,
} from "lucide-react";
import { ClosureMediaPreview } from "./ClosureMediaPreview";
import type { SessionClosureMediaItem } from "@/redux/types/event";

interface SessionClosureSectionProps {
  scheduleId: string;
}

function groupClosureSubmissions(
  media: SessionClosureMediaItem[],
  requiredStructures: { structure_id: string; name: string }[]
) {
  const recordings = media.filter((m) => m.media_type === "RECORDING");
  const knownIds = new Set(requiredStructures.map((s) => s.structure_id));

  const structureSections = requiredStructures.map((structure) => ({
    structure_id: structure.structure_id,
    name: structure.name,
    photos: media.filter(
      (m) =>
        m.media_type === "SESSION_PHOTO" &&
        m.structure_id === structure.structure_id
    ),
  }));

  const otherStructurePhotos = media.filter(
    (m) =>
      m.media_type === "SESSION_PHOTO" &&
      m.structure_id &&
      !knownIds.has(m.structure_id)
  );

  if (otherStructurePhotos.length > 0) {
    const byStructure = new Map<string, SessionClosureMediaItem[]>();
    for (const item of otherStructurePhotos) {
      const key = item.structure_id!;
      if (!byStructure.has(key)) byStructure.set(key, []);
      byStructure.get(key)!.push(item);
    }
    for (const [structureId, photos] of byStructure) {
      structureSections.push({
        structure_id: structureId,
        name: photos[0]?.structure?.name ?? "Other structure",
        photos,
      });
    }
  }

  return { recordings, structureSections };
}

function ClosureMediaCard({ item }: { item: SessionClosureMediaItem }) {
  if (!item.attachment) return null;

  return (
    <div className="border rounded-lg p-3 space-y-2 bg-white">
      <ClosureMediaPreview
        fileName={item.attachment.file_name}
        filePath={item.attachment.file_path}
        compact
      />
      {item.uploader && (
        <p className="text-xs text-slate-500">by {item.uploader.full_name}</p>
      )}
    </div>
  );
}

export function SessionClosureSection({ scheduleId }: SessionClosureSectionProps) {
  const { user, hasPermission } = useAuth();
  const [recordingIds, setRecordingIds] = useState<string[]>([]);
  const [photoIds, setPhotoIds] = useState<string[]>([]);
  const [referenceDocIds, setReferenceDocIds] = useState<string[]>([]);

  const canAccess =
    hasPermission("SESSION_CLOSURE:ACCESS") ||
    hasPermission("SESSION_CLOSURE:VIEW_SUBMISSIONS");

  const { data: closure, isLoading, isError } = useGetSessionClosureQuery(
    scheduleId,
    { skip: !canAccess }
  );

  const [uploadRecording, { isLoading: uploadingRecording }] =
    useUploadSessionRecordingMutation();
  const [uploadPhotos, { isLoading: uploadingPhotos }] =
    useUploadSessionPhotosMutation();
  const [uploadReferenceDocuments, { isLoading: uploadingReferenceDocs }] =
    useUploadReferenceDocumentsMutation();
  const [finalize, { isLoading: finalizing }] =
    useFinalizeSessionClosureMutation();

  if (!canAccess) return null;

  if (isLoading) {
    return (
      <div className="bg-white p-6 rounded-lg border shadow-sm space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }

  if (isError || !closure) {
    return (
      <div className="bg-white p-6 rounded-lg border shadow-sm">
        <div className="flex items-center gap-2 text-red-700 bg-red-50 border border-red-200 rounded-lg p-3 text-sm">
          <AlertCircle className="h-4 w-4 shrink-0" />
          Unable to load session closure data. Please refresh the page or try again
          later.
        </div>
      </div>
    );
  }

  const eventCreatorId = closure.schedule.event?.created_by;
  const isCreator = user?.user_id === eventCreatorId;
  const isClosed = closure.schedule.closure_status === "CLOSED";
  const showSection =
    closure.is_ready_for_closure ||
    isClosed ||
    closure.schedule.closure_status === "PENDING_CLOSURE";

  if (!showSection && closure.schedule.closure_status === "NOT_APPLICABLE") {
    return null;
  }

  const canUploadRecording =
    isCreator &&
    hasPermission("SESSION_CLOSURE:UPLOAD_RECORDING") &&
    !isClosed &&
    closure.is_ready_for_closure;

  const canUploadPhotos =
    hasPermission("SESSION_CLOSURE:UPLOAD_PHOTOS") &&
    !isClosed &&
    closure.is_ready_for_closure &&
    Boolean(user?.structure_id);

  const userStructureRequirement = closure.required_structures.find(
    (s) => s.structure_id === user?.structure_id
  );

  const canShowFinalizeButton =
    isCreator &&
    hasPermission("SESSION_CLOSURE:CLOSE") &&
    !isClosed &&
    closure.is_ready_for_closure;

  const canViewSubmissions = hasPermission("SESSION_CLOSURE:VIEW_SUBMISSIONS");

  const handleSaveRecording = async () => {
    const attachmentId = recordingIds[0];
    if (!attachmentId) {
      toast.error("Please upload a session recording first");
      return;
    }
    try {
      await uploadRecording({
        scheduleId,
        attachment_id: attachmentId,
      }).unwrap();
      toast.success("Session recording saved");
      setRecordingIds([]);
    } catch (err: unknown) {
      const message =
        (err as { data?: { message?: string } })?.data?.message ||
        "Failed to save recording";
      toast.error(message);
    }
  };

  const handleSavePhotos = async () => {
    if (!user?.structure_id) {
      toast.error("Your account is not linked to a structure");
      return;
    }
    if (photoIds.length === 0) {
      toast.error("Please upload at least one session photo");
      return;
    }
    try {
      await uploadPhotos({
        scheduleId,
        structure_id: user.structure_id,
        attachment_ids: photoIds,
      }).unwrap();
      toast.success("Session photos saved");
      setPhotoIds([]);
    } catch (err: unknown) {
      const message =
        (err as { data?: { message?: string } })?.data?.message ||
        "Failed to save photos";
      toast.error(message);
    }
  };

  const handleSaveReferenceDocuments = async () => {
    if (referenceDocIds.length === 0) {
      toast.error("Please upload at least one reference document");
      return;
    }
    try {
      await uploadReferenceDocuments({
        scheduleId,
        attachment_ids: referenceDocIds,
      }).unwrap();
      toast.success("Reference documents saved");
      setReferenceDocIds([]);
    } catch (err: unknown) {
      const message =
        (err as { data?: { message?: string } })?.data?.message ||
        "Failed to save reference documents";
      toast.error(message);
    }
  };

  const handleFinalize = async () => {
    if (
      !(await confirmDialog({
        title: "Officially close this session?",
        description: "The parent event will remain open.",
        confirmLabel: "Close session",
      }))
    ) {
      return;
    }
    try {
      await finalize(scheduleId).unwrap();
      toast.success("Session closed successfully");
    } catch (err: unknown) {
      const data = (err as { data?: { message?: string; errors?: string[] } })
        ?.data;
      toast.error(data?.message || "Failed to close session");
      if (data?.errors?.length) {
        data.errors.forEach((e) => toast.error(e));
      }
    }
  };

  const recordingDone = Boolean(closure.schedule.recording_attachment_id);

  const { recordings, structureSections } = groupClosureSubmissions(
    closure.media,
    closure.required_structures
  );
  const referenceDocuments = closure.media.filter(
    (m) => m.media_type === "REFERENCE_DOCUMENT"
  );
  const hasScheduleRecording = Boolean(closure.schedule.recordingAttachment);
  const hasSubmissions =
    recordings.length > 0 ||
    hasScheduleRecording ||
    referenceDocuments.length > 0 ||
    structureSections.some((s) => s.photos.length > 0);

  const checklistItems: Array<{
    id: string;
    done: boolean;
    label: string;
    detail?: string;
  }> = [
    {
      id: "recording",
      done: recordingDone,
      label: "Session recording uploaded by event creator",
    },
    ...closure.required_structures.map((s) => ({
      id: s.structure_id,
      done: s.has_photos,
      label: `Session photos from ${s.name}`,
      detail: s.photo_count > 0 ? `${s.photo_count} photo(s)` : undefined,
    })),
  ];

  return (
    <div className="bg-white p-6 rounded-lg border shadow-sm space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Lock className="h-5 w-5 text-primary" />
            Session Closure
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            After this schedule is completed, upload closure materials before the
            event creator officially closes this session. The parent event is not
            affected.
          </p>
        </div>
        <Badge
          variant={
            isClosed
              ? "secondary"
              : closure.is_ready_for_closure
                ? "default"
                : "outline"
          }
        >
          {closure.schedule.closure_status === "CLOSED"
            ? "Closed"
            : closure.is_ready_for_closure
              ? "Pending closure"
              : "Not ready"}
        </Badge>
      </div>

      {!closure.is_ready_for_closure && !isClosed && (
        <div className="flex items-center gap-2 text-amber-700 bg-amber-50 border border-amber-200 rounded-lg p-3 text-sm">
          <AlertCircle className="h-4 w-4 shrink-0" />
          This schedule must reach completed status before starting session closure.
        </div>
      )}

      {closure.is_ready_for_closure && !isClosed && (
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-slate-700 uppercase tracking-wide">
            Closure checklist
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
            {checklistItems.map((item) => (
              <div
                key={item.id}
                className={`flex items-start gap-2 border p-2 rounded-md text-sm ${
                  item.done
                    ? "border-green-200 bg-green-50"
                    : "border-gray-200 bg-white hover:bg-gray-50"
                }`}
              >
                {item.done ? (
                  <CheckCircle2 className="h-4 w-4 text-green-600 shrink-0 mt-0.5" />
                ) : (
                  <Circle className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
                )}
                <span className="font-medium text-slate-700 leading-snug">
                  {item.label}
                  {item.detail && (
                    <span className="block text-xs font-normal text-slate-500 mt-0.5">
                      {item.detail}
                    </span>
                  )}
                </span>
              </div>
            ))}
          </div>
          {closure.validation_errors.length > 0 && isCreator && (
            <div className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg p-3">
              {closure.validation_errors.map((e) => (
                <p key={e}>{e}</p>
              ))}
            </div>
          )}
        </div>
      )}

      {canUploadRecording && (
        <div className="border rounded-lg p-4 space-y-3">
          <h3 className="font-semibold flex items-center gap-2">
            <Video className="h-4 w-4" />
            Session recording (creator only)
          </h3>
          {recordingDone && closure.schedule.recordingAttachment && (
            <div className="space-y-2">
              <p className="text-sm font-medium text-green-700">Current recording</p>
              <ClosureMediaPreview
                fileName={closure.schedule.recordingAttachment.file_name}
                filePath={closure.schedule.recordingAttachment.file_path}
              />
            </div>
          )}
          <FileUploadField
            id={`session-closure-recording-${scheduleId}`}
            label="Upload recording / video"
            value={recordingIds}
            onChange={setRecordingIds}
            accept="video/*,audio/*,.mp4,.webm,.mov"
            multiple={false}
            required
          />
          <Button
            onClick={handleSaveRecording}
            disabled={uploadingRecording || recordingIds.length === 0}
          >
            {uploadingRecording ? "Saving…" : "Save recording"}
          </Button>
        </div>
      )}

      {canUploadRecording && (
        <div className="border rounded-lg p-4 space-y-3">
          <h3 className="font-semibold flex items-center gap-2">
            <FileText className="h-4 w-4" />
            Reference documents (optional)
          </h3>
          <p className="text-sm text-slate-500">
            Upload slides, PDFs, or other session materials. This does not replace
            the required recording or photos.
          </p>
          {referenceDocuments.length > 0 && (
            <div className="grid gap-3 sm:grid-cols-2">
              {referenceDocuments.map((item) => (
                <ClosureMediaCard
                  key={item.event_closure_media_id}
                  item={item}
                />
              ))}
            </div>
          )}
          <FileUploadField
            id={`session-closure-reference-docs-${scheduleId}`}
            label="Upload reference documents"
            value={referenceDocIds}
            onChange={setReferenceDocIds}
            accept=".pdf,.ppt,.pptx,.doc,.docx,.xls,.xlsx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation"
            multiple
          />
          <Button
            onClick={handleSaveReferenceDocuments}
            disabled={uploadingReferenceDocs || referenceDocIds.length === 0}
          >
            {uploadingReferenceDocs ? "Saving…" : "Save reference documents"}
          </Button>
        </div>
      )}

      {canUploadPhotos && userStructureRequirement && (
        <div className="border rounded-lg p-4 space-y-3">
          <h3 className="font-semibold flex items-center gap-2">
            <ImageIcon className="h-4 w-4" />
            Session photos — {userStructureRequirement.name}
          </h3>
          {userStructureRequirement.has_photos && (
            <div className="space-y-3">
              <p className="text-sm text-green-700">
                Your structure has submitted {userStructureRequirement.photo_count}{" "}
                photo(s). You may add more if needed.
              </p>
              {closure.media.some(
                (m) =>
                  m.media_type === "SESSION_PHOTO" &&
                  m.structure_id === user?.structure_id
              ) && (
                <div className="grid gap-3 sm:grid-cols-2">
                  {closure.media
                    .filter(
                      (m) =>
                        m.media_type === "SESSION_PHOTO" &&
                        m.structure_id === user?.structure_id
                    )
                    .map((item) => (
                      <ClosureMediaCard
                        key={item.event_closure_media_id}
                        item={item}
                      />
                    ))}
                </div>
              )}
            </div>
          )}
          <FileUploadField
            id={`session-closure-photos-${scheduleId}`}
            label="Upload session photos"
            value={photoIds}
            onChange={setPhotoIds}
            accept="image/*"
            multiple
          />
          <Button
            onClick={handleSavePhotos}
            disabled={uploadingPhotos || photoIds.length === 0}
          >
            {uploadingPhotos ? "Saving…" : "Save photos"}
          </Button>
        </div>
      )}

      {canUploadPhotos && !userStructureRequirement && (
        <p className="text-sm text-slate-500">
          Your structure is not required to submit closure photos for this session.
        </p>
      )}

      {canShowFinalizeButton && (
        <div className="border-t pt-4">
          <Button
            className="bg-primary hover:bg-primary/90"
            onClick={handleFinalize}
            disabled={finalizing || !closure.can_finalize}
          >
            {finalizing ? "Closing session…" : "Officially close session"}
          </Button>
          {!closure.can_finalize && (
            <p className="text-xs text-slate-500 mt-2">
              Complete all uploads above before closing.
            </p>
          )}
        </div>
      )}

      {isCreator &&
        !canShowFinalizeButton &&
        !isClosed &&
        hasPermission("SESSION_CLOSURE:CLOSE") && (
          <p className="text-sm text-slate-500">
            Only you, as the event creator, can officially close this session once all
            requirements are met.
          </p>
        )}

      {canViewSubmissions && hasSubmissions && (
        <div className="border-t pt-4 space-y-6">
          <h3 className="font-semibold text-slate-800">Closure submissions</h3>

          {(recordings.length > 0 || hasScheduleRecording) && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Video className="h-4 w-4 text-primary" />
                <h4 className="font-semibold text-slate-800">Session recording</h4>
                <Badge variant="outline" className="text-xs">
                  Event creator
                </Badge>
              </div>
              <div className="border rounded-lg p-4 bg-slate-50 space-y-3">
                {hasScheduleRecording && closure.schedule.recordingAttachment && (
                  <ClosureMediaPreview
                    fileName={closure.schedule.recordingAttachment.file_name}
                    filePath={closure.schedule.recordingAttachment.file_path}
                  />
                )}
                {recordings
                  .filter(
                    (r) =>
                      r.attachment?.attachment_id !==
                      closure.schedule.recording_attachment_id
                  )
                  .map((item) => (
                    <ClosureMediaCard
                      key={item.event_closure_media_id}
                      item={item}
                    />
                  ))}
              </div>
            </div>
          )}

          {referenceDocuments.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-primary" />
                <h4 className="font-semibold text-slate-800">Reference documents</h4>
                <Badge variant="secondary" className="text-xs">
                  {referenceDocuments.length} file
                  {referenceDocuments.length !== 1 ? "s" : ""}
                </Badge>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {referenceDocuments.map((item) => (
                  <ClosureMediaCard
                    key={item.event_closure_media_id}
                    item={item}
                  />
                ))}
              </div>
            </div>
          )}

          {structureSections
            .filter((section) => section.photos.length > 0)
            .map((section) => (
              <div key={section.structure_id} className="space-y-3">
                <div className="flex items-center gap-2">
                  <ImageIcon className="h-4 w-4 text-primary" />
                  <h4 className="font-semibold text-slate-800">{section.name}</h4>
                  <Badge variant="secondary" className="text-xs">
                    {section.photos.length} photo
                    {section.photos.length !== 1 ? "s" : ""}
                  </Badge>
                </div>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {section.photos.map((item) => (
                    <ClosureMediaCard
                      key={item.event_closure_media_id}
                      item={item}
                    />
                  ))}
                </div>
              </div>
            ))}
        </div>
      )}

      {isClosed && (
        <p className="text-sm text-slate-600">
          This session was closed
          {closure.schedule.closed_at &&
            ` on ${new Date(closure.schedule.closed_at).toLocaleString()}`}
          . The parent event remains unchanged.
        </p>
      )}
    </div>
  );
}
