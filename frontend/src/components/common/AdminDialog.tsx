"use client";

import type { ReactNode } from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

const SIZE = {
  sm: "sm:max-w-md",
  md: "sm:max-w-lg",
  lg: "sm:max-w-2xl",
  xl: "sm:max-w-4xl",
} as const;

export interface AdminDialogProps {
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  /** Shown beside the title, e.g. a reference number or status. */
  status?: ReactNode;
  /** Fixed strip under the header, e.g. <DialogTabs />. */
  toolbar?: ReactNode;
  size?: keyof typeof SIZE;
  children: ReactNode;
  bodyClassName?: string;
}

/**
 * The admin portal's modal window: fixed header, scrolling body, Escape and the
 * close button both close it. Clicking the backdrop does nothing, so a half
 * filled form is not lost by accident. Render it only while it should be open.
 */
export function AdminDialog({
  onClose,
  title,
  description,
  status,
  toolbar,
  size = "md",
  children,
  bodyClassName,
}: AdminDialogProps) {
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        className={cn(
          "flex max-h-[calc(100dvh-2rem)] flex-col gap-0 overflow-hidden p-0 sm:p-0",
          SIZE[size]
        )}
        onInteractOutside={(e) => e.preventDefault()}
        {...(description ? {} : { "aria-describedby": undefined })}
      >
        <header className="shrink-0 border-b border-border px-4 py-4 pr-14 sm:px-6 sm:pr-16">
          <div className="flex flex-wrap items-center gap-2">
            <DialogTitle className="min-w-0 break-words">{title}</DialogTitle>
            {status}
          </div>
          {description && (
            <DialogDescription className="mt-1">{description}</DialogDescription>
          )}
        </header>
        {toolbar}
        <div className={cn("min-h-0 flex-1 overflow-y-auto p-4 sm:p-6", bodyClassName)}>
          {children}
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** Cancel / Save row. Stays visible at the bottom while a long form scrolls. */
export function DialogActions({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "sticky -bottom-4 z-10 -mx-4 !-mb-4 flex flex-col-reverse gap-2 border-t border-border bg-card px-4 py-3 sm:-bottom-6 sm:-mx-6 sm:!-mb-6 sm:flex-row sm:justify-end sm:px-6",
        className
      )}
    >
      {children}
    </div>
  );
}

export interface DialogTabsProps<T extends string> {
  label: string;
  tabs: { id: T; label: ReactNode }[];
  value: T;
  onChange: (id: T) => void;
}

/** Section switcher for the AdminDialog `toolbar`. */
export function DialogTabs<T extends string>({ label, tabs, value, onChange }: DialogTabsProps<T>) {
  return (
    <div
      role="group"
      aria-label={label}
      className="flex shrink-0 gap-1 overflow-x-auto border-b border-border px-4 sm:px-6"
    >
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          aria-pressed={value === tab.id}
          onClick={() => onChange(tab.id)}
          className={cn(
            "-mb-px whitespace-nowrap border-b-2 px-3 py-2.5 text-sm font-medium outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-inset focus-visible:ring-ring/50",
            value === tab.id
              ? "border-primary text-primary"
              : "border-transparent text-slate-600 hover:text-slate-900"
          )}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
