"use client";

import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

export interface PageHeaderProps {
  title: ReactNode;
  /** One line under the title (meta or short description). */
  description?: ReactNode;
  /** Status badge shown next to the title. */
  status?: ReactNode;
  /** Shows a back button linking here. */
  backHref?: string;
  /** Shows a back button calling this (used when there is no backHref). */
  onBack?: () => void;
  backLabel?: string;
  /** Buttons: right side on desktop, full width below the title on phones. */
  actions?: ReactNode;
  className?: string;
}

/** Page header (design system §8): back, title + status, one meta line, actions. */
export function PageHeader({
  title,
  description,
  status,
  backHref,
  onBack,
  backLabel = "Back",
  actions,
  className,
}: PageHeaderProps) {
  const backButton = backHref ? (
    <Button asChild variant="ghost" size="icon" className="-ml-2 shrink-0" aria-label={backLabel}>
      <Link href={backHref}>
        <ArrowLeft />
      </Link>
    </Button>
  ) : onBack ? (
    <Button variant="ghost" size="icon" className="-ml-2 shrink-0" aria-label={backLabel} onClick={onBack}>
      <ArrowLeft />
    </Button>
  ) : null;

  return (
    <div
      className={cn(
        "flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between",
        className
      )}
    >
      <div className="flex min-w-0 items-start gap-2">
        {backButton}
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">{title}</h1>
            {status}
          </div>
          {description && (
            <p className="mt-1 text-sm text-slate-600">{description}</p>
          )}
        </div>
      </div>
      {actions && (
        <div className="flex flex-wrap gap-2 [&>*]:flex-1 sm:shrink-0 sm:[&>*]:flex-none">
          {actions}
        </div>
      )}
    </div>
  );
}

export default PageHeader;
