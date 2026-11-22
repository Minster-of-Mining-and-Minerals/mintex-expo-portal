"use client";

import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

export type KpiTone = "default" | "success" | "info" | "warning" | "danger";

const ICON_TONE: Record<KpiTone, string> = {
  default: "bg-slate-100 text-primary",
  success: "bg-green-100 text-green-800",
  info: "bg-sky-100 text-sky-800",
  warning: "bg-amber-100 text-amber-900",
  danger: "bg-red-100 text-red-700",
};

const NOTE_TONE: Record<KpiTone, string> = {
  default: "text-slate-600",
  success: "text-green-800",
  info: "text-sky-800",
  warning: "text-amber-900",
  danger: "text-red-700",
};

export interface KpiTileProps {
  label: ReactNode;
  value: ReactNode;
  /** Short note under the number, e.g. "3 overdue". */
  note?: ReactNode;
  icon?: LucideIcon;
  tone?: KpiTone;
  /** When set, the whole tile links to the filtered list behind the number. */
  href?: string;
  className?: string;
}

/** KPI tile (design system §6): label, big number, short note; optionally a link. */
export function KpiTile({
  label,
  value,
  note,
  icon: Icon,
  tone = "default",
  href,
  className,
}: KpiTileProps) {
  const body = (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-xs font-medium text-slate-500">{label}</p>
        <p className="mt-1 text-2xl font-bold tabular-nums text-slate-900 sm:text-[28px] sm:leading-9">
          {value}
        </p>
        {note && <p className={cn("mt-1 text-xs", NOTE_TONE[tone])}>{note}</p>}
      </div>
      {Icon && (
        <div
          className={cn(
            "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",
            ICON_TONE[tone]
          )}
          aria-hidden="true"
        >
          <Icon className="h-5 w-5" />
        </div>
      )}
    </div>
  );

  const base = "block rounded-xl border border-border bg-card p-3 sm:p-4";

  if (href) {
    return (
      <Link
        href={href}
        className={cn(
          base,
          "transition-shadow duration-150 hover:shadow-md focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
          className
        )}
      >
        {body}
      </Link>
    );
  }

  return <div className={cn(base, className)}>{body}</div>;
}

export default KpiTile;
