"use client";

import { useState } from "react";
import { Eye, FileText, X } from "lucide-react";
import { getFileUrl, getFileType } from "@/utils/fileUrl";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

function shortenFileName(name: string, maxLength = 28) {
  if (name.length <= maxLength) return name;
  const dot = name.lastIndexOf(".");
  const ext = dot > 0 ? name.slice(dot) : "";
  const baseMax = maxLength - ext.length - 1;
  return `${name.slice(0, Math.max(baseMax, 8))}…${ext}`;
}

interface IssueAttachmentCardProps {
  fileName: string;
  filePath: string;
  uploadedAt?: string;
  className?: string;
}

export function IssueAttachmentCard({
  fileName,
  filePath,
  uploadedAt,
  className,
}: IssueAttachmentCardProps) {
  const [open, setOpen] = useState(false);
  const url = getFileUrl(filePath);
  const type = getFileType(fileName);
  const canPreviewInModal =
    type === "image" || type === "video" || type === "audio" || type === "pdf";

  const handlePreview = () => {
    if (canPreviewInModal) {
      setOpen(true);
      return;
    }
    window.open(url, "_blank", "noopener,noreferrer");
  };

  return (
    <>
      <div
        className={cn(
          "flex items-center gap-3 rounded-lg border border-border bg-card p-3 min-w-0 shadow-sm",
          className
        )}
      >
        <FileText className="h-5 w-5 shrink-0 text-primary" />
        <div className="min-w-0 flex-1">
          <p
            className="truncate text-sm font-medium text-foreground"
            title={fileName}
          >
            {shortenFileName(fileName)}
          </p>
          {uploadedAt ? (
            <p className="text-xs text-muted-foreground">
              {new Date(uploadedAt).toLocaleDateString()}
            </p>
          ) : null}
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-8 w-8 shrink-0 text-primary hover:bg-muted"
          aria-label={`Preview ${fileName}`}
          onClick={handlePreview}
        >
          <Eye className="h-4 w-4" />
        </Button>
      </div>

      {open && canPreviewInModal ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label={fileName}
        >
          <div
            className="relative max-h-[90vh] w-full max-w-3xl overflow-auto rounded-lg bg-background p-4 shadow-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="absolute top-2 right-2 rounded-full p-2 hover:bg-muted"
              onClick={() => setOpen(false)}
              aria-label="Close preview"
            >
              <X className="h-5 w-5" />
            </button>

            <h3 className="mb-4 pr-10 text-lg font-semibold">{fileName}</h3>

            {type === "image" ? (
              <img
                src={url}
                alt={fileName}
                className="mx-auto max-h-[70vh] w-full object-contain"
              />
            ) : null}

            {type === "video" ? (
              <video
                src={url}
                controls
                className="mx-auto max-h-[70vh] w-full rounded-lg bg-black object-contain"
              >
                Your browser does not support video playback.
              </video>
            ) : null}

            {type === "audio" ? (
              <audio src={url} controls className="w-full">
                Your browser does not support audio playback.
              </audio>
            ) : null}

            {type === "pdf" ? (
              <iframe
                src={url}
                className="h-[70vh] w-full rounded-lg border border-border"
                title={fileName}
              />
            ) : null}
          </div>
        </div>
      ) : null}
    </>
  );
}

export const ISSUE_ATTACHMENT_GRID_CLASS =
  "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3";
