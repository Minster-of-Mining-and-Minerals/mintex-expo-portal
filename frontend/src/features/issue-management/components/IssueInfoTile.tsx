"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { isEmptyContent } from "./issueDetailUtils";

interface IssueInfoTileProps {
  title: string;
  children: ReactNode;
  className?: string;
}

export function IssueInfoTile({ title, children, className }: IssueInfoTileProps) {
  if (isEmptyContent(children)) return null;

  return (
    <div
      className={cn(
        "rounded-md border border-border/70 bg-muted/25 p-2.5 min-w-0",
        className
      )}
    >
      <p className="text-xs font-semibold text-primary mb-1">{title}</p>
      <div className="text-sm text-muted-foreground whitespace-pre-line break-words">
        {children}
      </div>
    </div>
  );
}
