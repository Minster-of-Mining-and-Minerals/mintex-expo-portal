"use client";

import type { ReactNode } from "react";
import { AlertTriangle, Inbox, RotateCcw, type LucideIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export interface EmptyStateProps {
  /** One sentence, e.g. "No events yet." */
  title: ReactNode;
  description?: ReactNode;
  icon?: LucideIcon;
  /** The next action, e.g. a "Create event" button or "Clear filters". */
  action?: ReactNode;
  className?: string;
}

/** Empty / no-results state (design system §13): icon + one sentence + next action. */
export function EmptyState({
  title,
  description,
  icon: Icon = Inbox,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div className={cn("flex flex-col items-center justify-center gap-2 px-4 py-10 text-center", className)}>
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-500" aria-hidden="true">
        <Icon className="h-6 w-6" />
      </div>
      <p className="text-sm font-medium text-slate-900">{title}</p>
      {description && <p className="max-w-md text-sm text-slate-600">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export interface ErrorStateProps {
  /** What failed, e.g. "Couldn't load events." */
  title?: ReactNode;
  description?: ReactNode;
  /** Shows a Retry button that calls this (e.g. the query's refetch). */
  onRetry?: () => void;
  retrying?: boolean;
  className?: string;
}

/** Error state (design system §13): what failed + Retry. */
export function ErrorState({
  title = "Couldn't load this data.",
  description = "Check your internet connection and try again.",
  onRetry,
  retrying = false,
  className,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={cn("flex flex-col items-center justify-center gap-2 px-4 py-10 text-center", className)}
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-red-700" aria-hidden="true">
        <AlertTriangle className="h-6 w-6" />
      </div>
      <p className="text-sm font-medium text-slate-900">{title}</p>
      {description && <p className="max-w-md text-sm text-slate-600">{description}</p>}
      {onRetry && (
        <Button variant="outline" size="sm" className="mt-2" onClick={onRetry} loading={retrying}>
          {!retrying && <RotateCcw />}
          {retrying ? "Retrying…" : "Retry"}
        </Button>
      )}
    </div>
  );
}

/** Loading placeholder shaped like the rows that will replace it. */
export function RowsSkeleton({ rows = 5, className }: { rows?: number; className?: string }) {
  return (
    <div role="status" aria-label="Loading" className={cn("divide-y divide-border", className)}>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-4 px-4 py-4">
          <Skeleton className="h-9 w-9 shrink-0 rounded-lg" />
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className="h-4 w-2/5" />
            <Skeleton className="h-3 w-3/5" />
          </div>
          <Skeleton className="hidden h-6 w-20 rounded-full sm:block" />
        </div>
      ))}
    </div>
  );
}
