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
    iconWrap: "border-sky-500/30 bg-sky-500/15 text-sky-400",
  },
  sessions: {
    iconWrap: "border-indigo-500/30 bg-indigo-500/15 text-indigo-400",
  },
  users: {
    iconWrap: "border-purple-500/30 bg-purple-500/15 text-purple-400",
  },
  structures: {
    iconWrap: "border-amber-500/30 bg-amber-500/15 text-amber-400",
  },
  present: {
    iconWrap: "border-emerald-500/30 bg-emerald-500/15 text-emerald-400",
    value: "text-emerald-400",
  },
  absent: {
    iconWrap: "border-rose-500/30 bg-rose-500/15 text-rose-400",
    value: "text-rose-400",
  },
  completed: {
    iconWrap: "border-teal-500/30 bg-teal-500/15 text-teal-400",
  },
  ongoing: {
    iconWrap: "border-amber-500/30 bg-amber-500/15 text-amber-400",
  },
  upcoming: {
    iconWrap: "border-golden-classic/30 bg-golden-classic/15 text-golden-classic",
  },
  "issue-total": {
    iconWrap: "border-white/20 bg-white/10 text-white",
  },
  "issue-open": {
    iconWrap: "border-cyan-500/30 bg-cyan-500/15 text-cyan-400",
  },
  "issue-escalated": {
    iconWrap: "border-amber-500/30 bg-amber-500/15 text-amber-400",
  },
  "issue-resolved": {
    iconWrap: "border-emerald-500/30 bg-emerald-500/15 text-emerald-400",
    value: "text-emerald-400",
  },
  "issue-sla": {
    iconWrap: "border-rose-500/30 bg-rose-500/15 text-rose-400",
    value: "text-rose-400",
  },
  "issue-closed": {
    iconWrap: "border-slate-500/30 bg-slate-500/15 text-slate-300",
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
        "group relative overflow-hidden rounded-2xl border border-white/10 bg-[#0D1F3C]/80 p-5",
        "backdrop-blur shadow-xl transition-all duration-300 ease-out",
        "hover:-translate-y-1 hover:border-golden-classic/40 hover:shadow-2xl",
        className
      )}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-20"
        style={{
          backgroundImage:
            "radial-gradient(ellipse at 0% 0%, hsl(45,100%,50%,0.2) 0, transparent 60%)",
        }}
      />
      <div className="relative flex flex-col gap-3">
        <div className="flex items-start justify-between gap-3">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-white/50 leading-tight">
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
          <p className="text-xs text-white/40">{subtitle}</p>
        )}
      </div>
    </div>
  );
}
