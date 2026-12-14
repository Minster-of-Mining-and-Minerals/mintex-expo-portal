"use client";

import { AdminDialog } from "@/components/common/AdminDialog";
import React, { useState } from "react";
import { getFileUrl, getFileType } from "@/utils/fileUrl";
import { ExternalLink, Eye } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

interface ClosureMediaPreviewProps {
  fileName: string;
  filePath: string;
  className?: string;
  compact?: boolean;
}

export function ClosureMediaPreview({
  fileName,
  filePath,
  className,
  compact = false,
}: ClosureMediaPreviewProps) {
  const [open, setOpen] = useState(false);
  const url = getFileUrl(filePath);
  const type = getFileType(fileName);
  const canPreviewInModal = type === "image" || type === "video" || type === "audio";

  if (!canPreviewInModal) {
    return (
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className={cn(
          "inline-flex items-center gap-1 text-sm text-primary hover:underline",
          className
        )}
      >
        <span className="truncate" title={fileName}>
          {fileName}
        </span>
        <ExternalLink className="h-3.5 w-3.5 shrink-0" />
      </a>
    );
  }

  return (
    <>
      <div
        className={cn(
          "flex items-center justify-between gap-2 rounded-md border border-slate-200 bg-slate-50",
          compact ? "p-2" : "p-2.5",
          className
        )}
      >
        <span
          className={cn(
            "truncate text-slate-700 flex-1 min-w-0",
            compact ? "text-xs" : "text-sm"
          )}
          title={fileName}
        >
          {fileName}
        </span>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={() => setOpen(true)}
          className="h-8 w-8 shrink-0 text-primary hover:bg-slate-100"
          aria-label={`Preview ${fileName}`}
        >
          <Eye className="h-5 w-5" />
        </Button>
      </div>

      {open && (
        <AdminDialog size="lg" title={fileName} onClose={() => setOpen(false)}>
            {type === "image" && (
              <img
                src={url}
                alt={fileName}
                className="mx-auto max-h-[70vh] w-full object-contain"
              />
            )}

            {type === "video" && (
              <video
                src={url}
                controls
                className="mx-auto max-h-[70vh] w-full rounded-lg bg-black object-contain"
              >
                Your browser does not support video playback.
              </video>
            )}

            {type === "audio" && (
              <audio src={url} controls className="w-full">
                Your browser does not support audio playback.
              </audio>
            )}
        </AdminDialog>
      )}
    </>
  );
}
