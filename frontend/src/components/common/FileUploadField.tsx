"use client";
import React, { useState, useEffect } from "react";
import { Trash2, Upload, Loader2, Eye, X } from "lucide-react";
import { toast } from "sonner";
import {
  useUploadAttachmentsMutation,
  useDeleteAttachmentMutation,
  useGetAttachmentsQuery,
} from "@/redux/api/attachementApi";
import { getFileUrl, getFileType } from "../../utils/fileUrl";
import { Label } from "../ui/label";
import { Button } from "../ui/button";

interface FileUploadFieldProps {
  id: string;
  label: string;
  value: string[];
  onChange: (value: string[]) => void;
  required?: boolean;
  accept?: string;
  error?: string;
  className?: string;
  labelClass?: string;
  fieldClass?: string;
  multiple?: boolean;
  showPreview?: boolean;
}

export const FileUploadField: React.FC<FileUploadFieldProps> = ({
  id,
  label,
  value = [],
  onChange,
  required = false,
  accept = "image/*,.pdf",
  error,
  className = "",
  labelClass = "",
  fieldClass = "",
  multiple = true,
  showPreview = true,
}) => {
  const [uploadAttachments, { isLoading: isUploading }] =
    useUploadAttachmentsMutation();
  const [deleteAttachment] = useDeleteAttachmentMutation();
  const { data: attachmentsResponse } = useGetAttachmentsQuery();

  const [files, setFiles] = useState<
    {
      attachment_id: string;
      file_name: string;
      previewUrl?: string | null;
    }[]
  >([]);
  const [previewFile, setPreviewFile] = useState<
    { file_name: string; previewUrl?: string | null } | null
  >(null);

  const valueKey = value.join(",");

  // Sync displayed files when `value` (attachment ids) or attachment list changes
  useEffect(() => {
    if (!attachmentsResponse) return;
    if (value.length === 0) {
      setFiles([]);
      return;
    }
    const all = attachmentsResponse.attachments || [];
    const mapped = value
      .map((id) => all.find((a) => a.attachment_id === id))
      .filter(Boolean)
      .map((a) => ({
        attachment_id: a!.attachment_id,
        file_name: a!.file_name,
        previewUrl: getFileUrl(a!.file_path),
      }));
    if (mapped.length === 0) return;
    setFiles(mapped);
  }, [attachmentsResponse, valueKey]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = e.target.files;
    if (!selectedFiles || selectedFiles.length === 0) return;

    if (!multiple && selectedFiles.length > 1) {
      toast.error("Please select a single file");
      e.target.value = "";
      return;
    }

    const uploadPromises = Array.from(selectedFiles).map(async (file) => {
      try {
        const result = await uploadAttachments({ files: [file] }).unwrap();
        if (result.attachments.length > 0) {
          const uploaded = result.attachments[0];
          return {
            ...uploaded,
            previewUrl: getFileUrl(uploaded.file_path),
          };
        }
      } catch {
        toast.error(`Failed to upload ${file.name}`);
        return null;
      }
    });

    const uploadedFiles = (await Promise.all(uploadPromises)).filter(
      Boolean
    ) as { attachment_id: string; file_name: string; previewUrl?: string }[];

    if (uploadedFiles.length > 0) {
      if (!multiple) {
        const chosen = uploadedFiles[uploadedFiles.length - 1];
        setFiles([chosen]);
        onChange([chosen.attachment_id]);
      } else {
        const updatedFiles = [...files, ...uploadedFiles];
        setFiles(updatedFiles);
        onChange(updatedFiles.map((f) => f.attachment_id));
      }
      uploadedFiles.forEach((f) => toast.success(`${f.file_name} uploaded`));
    }
    e.target.value = "";
  };

  const handleDelete = async (attachment_id: string) => {
    try {
      await deleteAttachment(attachment_id).unwrap();
      const updatedFiles = files.filter(
        (f) => f.attachment_id !== attachment_id
      );
      setFiles(updatedFiles);
      onChange(updatedFiles.map((f) => f.attachment_id));
      toast.success("File removed successfully");
    } catch {
      toast.error("Failed to delete file");
    }
  };

  // Cleanup previews
  useEffect(() => {
    return () => {
      files.forEach((f) => f.previewUrl && URL.revokeObjectURL(f.previewUrl));
    };
  }, [files]);

  return (
    <div className={`space-y-2 ${className}`}>
      <Label
        htmlFor={id}
        className={`${labelClass ?? "text-sm font-medium"}  cursor-pointer`}
      >
        {label} {required && <span className="text-red-600" aria-hidden="true">*</span>}
      </Label>

      <div
        className={`${fieldClass} mt-2 relative flex flex-col items-center justify-center border border-input rounded-lg border-dashed bg-card p-4 hover:bg-slate-50 transition-colors cursor-pointer focus-within:ring-[3px] focus-within:ring-ring/50 ${error ? "border-red-600" : ""
          }`}
      >
        <input
          id={id}
          type="file"
          accept={accept}
          multiple={multiple}
          onChange={handleFileChange}
          disabled={isUploading}
          className="absolute inset-0 opacity-0 cursor-pointer"
        />

        {isUploading ? (
          <Loader2 className="animate-spin w-6 h-6 text-slate-500" />
        ) : (
          <div className="flex flex-col items-center justify-center space-y-2">
            <Upload className="w-6 h-6 text-slate-500" />
            <p className="text-sm text-slate-600">Click or drag to upload</p>
          </div>
        )}
      </div>

      {/* Uploaded files */}
      {files.length > 0 && showPreview && (
        <div className="grid grid-cols-1 gap-2 mt-2">
          {files.map((file) => (
            <div
              key={file.attachment_id}
              className="flex items-center justify-between rounded-lg border border-border bg-slate-50 p-2"
            >
              <span
                className="text-sm text-slate-700 truncate flex-1 min-w-0"
                title={file.file_name}
              >
                {file.file_name}
              </span>
              <div className="flex gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => setPreviewFile(file)}
                  aria-label={`Preview ${file.file_name}`}
                  className="w-8 h-8 text-primary hover:bg-slate-100"
                >
                  <Eye className="w-4 h-4" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => handleDelete(file.attachment_id)}
                  aria-label={`Remove ${file.file_name}`}
                  className="w-8 h-8 text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {error && <p role="alert" className="text-[13px] text-red-700">{error}</p>}

      {/* Modal */}
      {previewFile && showPreview && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-card rounded-xl border border-border shadow-lg max-w-3xl w-full max-h-[90vh] p-4 relative overflow-auto">
            <button
              type="button"
              aria-label="Close preview"
              className="absolute top-2 right-2 p-2 rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              onClick={() => setPreviewFile(null)}
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-base font-semibold text-slate-900 mb-4 pr-10">{previewFile.file_name}</h3>

            {getFileType(previewFile.file_name) === "image" &&
              previewFile.previewUrl && (
                <img
                  src={previewFile.previewUrl}
                  alt={previewFile.file_name}
                  className="w-full h-auto max-h-[70vh] object-contain"
                />
              )}

            {getFileType(previewFile.file_name) === "video" &&
              previewFile.previewUrl && (
                <video
                  src={previewFile.previewUrl}
                  controls
                  className="w-full max-h-[70vh] rounded-lg bg-black object-contain"
                >
                  Your browser does not support video playback.
                </video>
              )}

            {getFileType(previewFile.file_name) === "audio" &&
              previewFile.previewUrl && (
                <audio src={previewFile.previewUrl} controls className="w-full">
                  Your browser does not support audio playback.
                </audio>
              )}

            {getFileType(previewFile.file_name) === "pdf" &&
              previewFile.previewUrl && (
                <iframe
                  src={previewFile.previewUrl}
                  className="w-full h-[70vh]"
                  title={previewFile.file_name}
                />
              )}

            {!previewFile.previewUrl && (
              <p className="text-sm text-slate-600">Cannot preview this file type.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

/** Alias for feature modules that refer to this component as `FileUploadComponent`. */
export const FileUploadComponent = FileUploadField;
