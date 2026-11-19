"use client";

import { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export type DashboardStatVariant =
  | "events"
  | "sessions"
  | "users"
  | "structures"
  | "present"
  | "absent"
  | "completed"
  | "ongoing"
  | "upcoming"
  | "issue-open"
  | "issue-escalated"
  | "issue-resolved"
  | "issue-sla"
  | "issue-closed"
  | "issue-total";

const variantStyles: Record<
  DashboardStatVariant,
  {
    iconWrap: string;
    value?: string;
  }
> = {
  events: {
    iconWrap: "border-golden-classic/40 bg-golden-classic/15 text-golden-classic",
    value: "text-golden-classic",
  },
  sessions: {
    iconWrap: "border-golden-classic/40 bg-golden-classic/15 text-golden-classic",
    value: "text-golden-classic",
  },
  users: {
    iconWrap: "border-golden-classic/40 bg-golden-classic/15 text-golden-classic",
    value: "text-golden-classic",
  },
  structures: {
    iconWrap: "border-golden-classic/40 bg-golden-classic/15 text-golden-classic",
    value: "text-golden-classic",
  },
  present: {
    iconWrap: "border-emerald-500/40 bg-emerald-500/20 text-emerald-400",
    value: "text-emerald-400",
  },
  absent: {
    iconWrap: "border-rose-500/40 bg-rose-500/20 text-rose-400",
    value: "text-rose-400",
  },
  completed: {
    iconWrap: "border-golden-classic/40 bg-golden-classic/15 text-golden-classic",
    value: "text-golden-classic",
  },
  ongoing: {
    iconWrap: "border-amber-400/40 bg-amber-400/20 text-amber-300",
    value: "text-amber-300",
  },
  upcoming: {
    iconWrap: "border-golden-classic/40 bg-golden-classic/15 text-golden-classic",
    value: "text-golden-classic",
  },
  "issue-total": {
    iconWrap: "border-golden-classic/40 bg-golden-classic/15 text-golden-classic",
    value: "text-golden-classic",
  },
  "issue-open": {
    iconWrap: "border-golden-classic/40 bg-golden-classic/15 text-golden-classic",
    value: "text-golden-classic",
  },
  "issue-escalated": {
    iconWrap: "border-amber-500/40 bg-amber-500/20 text-amber-300",
    value: "text-amber-300",
  },
  "issue-resolved": {
    iconWrap: "border-emerald-500/40 bg-emerald-500/20 text-emerald-400",
    value: "text-emerald-400",
  },
  "issue-sla": {
    iconWrap: "border-rose-500/40 bg-rose-500/20 text-rose-400",
    value: "text-rose-400",
  },
  "issue-closed": {
    iconWrap: "border-slate-400/40 bg-slate-400/20 text-slate-200",
    value: "text-slate-200",
  },
};

interface DashboardStatCardProps {
  title: string;
  value: number | string;
  icon: LucideIcon;
  variant?: DashboardStatVariant;
  subtitle?: string;
  className?: string;
}

export function DashboardStatCard({
  title,
  value,
  icon: Icon,
  variant = "events",
  subtitle,
  className,
}: DashboardStatCardProps) {
  const styles = variantStyles[variant];

  return (
    <div
      className={cn(
        "group relative overflow-hidden rounded-2xl border border-golden-classic/20 bg-[#0D1F3C]/90 p-5",
        "backdrop-blur shadow-xl transition-all duration-300 ease-out",
        "hover:-translate-y-1 hover:border-golden-classic/70 hover:shadow-2xl hover:bg-[#0D1F3C]",
        className
      )}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-20"
        style={{
          backgroundImage:
            "radial-gradient(ellipse at 0% 0%, hsl(45,100%,50%,0.25) 0, transparent 60%)",
        }}
      />
      <div className="relative flex flex-col gap-3">
        <div className="flex items-start justify-between gap-3">
          <p className="text-[12px] font-semibold uppercase tracking-wider text-amber-200/90 leading-tight group-hover:text-golden-classic transition-colors">
            {title}
          </p>
          <div
            className={cn(
              "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border shadow-sm",
              "transition-transform duration-300 group-hover:scale-110",
              styles.iconWrap
            )}
          >
            <Icon className="h-5 w-5" strokeWidth={2.25} />
          </div>
        </div>
        <p
          className={cn(
            "text-3xl font-bold tabular-nums tracking-tight",
            styles.value ?? "text-golden-classic"
          )}
        >
          {value}
        </p>
        {subtitle && (
          <p className="text-xs text-amber-100/70 font-medium">{subtitle}</p>
        )}
      </div>
    </div>
  );
}
