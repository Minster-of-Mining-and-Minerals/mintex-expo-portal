"use client";

import { FileText, Image as ImageIcon, Eye } from "lucide-react";
import { getFileType } from "@/utils/fileUrl";
import { ClosureMediaPreview } from "@/features/event-management/ClosureMediaPreview";
import { cn } from "@/lib/utils";

function fileIcon(type: string) {
  if (type === "image") return <ImageIcon className="h-4 w-4 text-primary" />;
  return <FileText className="h-4 w-4 text-muted-foreground" />;
}

interface IssueFileCardProps {
  fileName: string;
  filePath: string;
  className?: string;
}

export function IssueFileCard({ fileName, filePath, className }: IssueFileCardProps) {
  const type = getFileType(fileName);

  return (
    <div
      className={cn(
        "group rounded-md border border-border bg-card p-2 transition-all duration-200",
        "hover:border-primary/40 hover:bg-muted/40 hover:shadow-sm",
        className
      )}
    >
      <div className="flex items-center gap-2 mb-1.5">
        {fileIcon(type)}
        <p className="flex-1 min-w-0 text-xs font-medium truncate" title={fileName}>
          {fileName}
        </p>
        <Eye className="h-3.5 w-3.5 text-primary opacity-60 group-hover:opacity-100 shrink-0" />
      </div>
      <ClosureMediaPreview fileName={fileName} filePath={filePath} compact />
    </div>
  );
}
