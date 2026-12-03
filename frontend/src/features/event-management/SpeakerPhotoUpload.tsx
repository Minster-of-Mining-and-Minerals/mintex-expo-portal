"use client";

import { useId, useRef, useState } from "react";
import { ImagePlus, RefreshCw, Upload, UserRound, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useUploadAttachmentsMutation } from "@/redux/api/attachementApi";
import { toFileSrc } from "@/utils/fileUrl";

const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_FILE_MB = 5;

/**
 * Speaker photo: upload a file (click or drag and drop), replace or remove it.
 * The value is the uploaded file path (uploads/attachments/...), or a full URL kept from older records.
 */
export function SpeakerPhotoUpload({
  value,
  onChange,
}: {
  value?: string | null;
  onChange: (value: string) => void;
}) {
  const inputId = useId();
  const hintId = `${inputId}-hint`;
  const inputRef = useRef<HTMLInputElement>(null);
  const [upload, { isLoading }] = useUploadAttachmentsMutation();
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const src = toFileSrc(value);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    if (!IMAGE_TYPES.includes(file.type)) {
      setError("Choose a JPG, PNG or WebP image.");
      return;
    }
    if (file.size > MAX_FILE_MB * 1024 * 1024) {
      setError(`This image is ${(file.size / 1024 / 1024).toFixed(1)} MB. The limit is ${MAX_FILE_MB} MB.`);
      return;
    }
    try {
      const res = await upload({ files: [file] }).unwrap();
      const path = res.attachments?.[0]?.file_path;
      if (!path) throw new Error("no file");
      onChange(path.replace(/\\/g, "/"));
    } catch {
      setError("Upload failed. Check your connection and try again.");
    }
  };

  const fileInput = (
    <input
      ref={inputRef}
      id={inputId}
      type="file"
      accept={IMAGE_TYPES.join(",")}
      className="sr-only"
      aria-describedby={hintId}
      onChange={(e) => {
        void handleFile(e.target.files?.[0]);
        e.target.value = "";
      }}
    />
  );

  return (
    <div className="space-y-2">
      <span className="text-sm font-medium leading-none">Photo</span>
      {src ? (
        <div className="flex flex-wrap items-center gap-4 rounded-lg border border-border bg-slate-50 p-3">
          <img src={src} alt="Speaker photo" className="h-20 w-20 shrink-0 rounded-full border object-cover" />
          <div className="flex min-w-0 flex-1 flex-col text-sm">
            <span className="font-medium text-slate-900">Photo added</span>
            <span id={hintId} className="text-xs text-slate-600">
              Shown on the event page and the speakers page.
            </span>
          </div>
          <div className="flex gap-2">
            {fileInput}
            <Button type="button" variant="outline" size="sm" onClick={() => inputRef.current?.click()} loading={isLoading}>
              {!isLoading && <RefreshCw />} {isLoading ? "Uploading…" : "Replace"}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-red-700 hover:bg-red-50 hover:text-red-800"
              onClick={() => onChange("")}
            >
              <X /> Remove
            </Button>
          </div>
        </div>
      ) : (
        <label
          htmlFor={inputId}
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            void handleFile(e.dataTransfer.files?.[0]);
          }}
          className={`flex cursor-pointer items-center gap-4 rounded-lg border-2 border-dashed p-4 transition-colors focus-within:ring-2 focus-within:ring-ring/50 ${
            dragOver ? "border-primary bg-primary/5" : "border-slate-300 hover:border-slate-400 hover:bg-slate-50"
          }`}
        >
          {fileInput}
          <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500">
            {isLoading ? <Upload className="h-6 w-6 animate-pulse" /> : <UserRound className="h-7 w-7" />}
          </span>
          <span className="flex flex-col gap-0.5 text-sm">
            <span className="flex items-center gap-1.5 font-medium text-slate-900">
              <ImagePlus className="h-4 w-4" aria-hidden="true" />
              {isLoading ? "Uploading…" : "Upload a photo"}
            </span>
            <span id={hintId} className="text-xs text-slate-600">
              Click or drag an image here. JPG, PNG or WebP, up to {MAX_FILE_MB} MB. A square photo works best.
            </span>
          </span>
        </label>
      )}
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
