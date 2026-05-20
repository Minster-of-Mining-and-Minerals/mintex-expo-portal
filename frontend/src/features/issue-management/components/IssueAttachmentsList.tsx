"use client";

import type { IssueAttachmentRow } from "@/redux/types/issue";
import { ClosureMediaPreview } from "@/features/event-management/ClosureMediaPreview";

interface IssueAttachmentsListProps {
  attachments?: IssueAttachmentRow[];
  title?: string;
}

export function IssueAttachmentsList({
  attachments = [],
  title = "Attachments",
}: IssueAttachmentsListProps) {
  if (!attachments.length) {
    return (
      <p className="text-sm text-muted-foreground">No attachments.</p>
    );
  }

  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">{title}</p>
      <ul className="space-y-2">
        {attachments.map((row) => {
          const file = row.attachment;
          if (!file) return null;
          return (
            <li key={row.issue_attachment_id}>
              <ClosureMediaPreview
                fileName={file.file_name}
                filePath={file.file_path}
                compact
              />
            </li>
          );
        })}
      </ul>
    </div>
  );
}
