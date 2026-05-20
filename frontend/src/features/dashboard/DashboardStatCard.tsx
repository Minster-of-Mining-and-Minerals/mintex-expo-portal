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
  | "late"
  | "permitted"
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
    card: string;
    iconWrap: string;
    icon: string;
    value: string;
    glow: string;
  }
> = {
  events: {
    card: "from-[#094C81]/12 via-white to-[#0ea5e9]/8 border-[#094C81]/15",
    iconWrap: "bg-gradient-to-br from-[#094C81] to-[#0ea5e9] shadow-[#094C81]/25",
    icon: "text-white",
    value: "text-[#094C81]",
    glow: "group-hover:shadow-[#094C81]/20",
  },
  sessions: {
    card: "from-indigo-500/10 via-white to-violet-500/8 border-indigo-200/60",
    iconWrap: "bg-gradient-to-br from-indigo-600 to-violet-500 shadow-indigo-500/25",
    icon: "text-white",
    value: "text-indigo-900",
    glow: "group-hover:shadow-indigo-500/20",
  },
  users: {
    card: "from-violet-500/10 via-white to-purple-500/8 border-violet-200/60",
    iconWrap: "bg-gradient-to-br from-violet-600 to-purple-500 shadow-violet-500/25",
    icon: "text-white",
    value: "text-violet-900",
    glow: "group-hover:shadow-violet-500/20",
  },
  structures: {
    card: "from-slate-500/10 via-white to-slate-400/8 border-slate-200/70",
    iconWrap: "bg-gradient-to-br from-slate-600 to-slate-500 shadow-slate-500/25",
    icon: "text-white",
    value: "text-slate-900",
    glow: "group-hover:shadow-slate-500/20",
  },
  present: {
    card: "from-emerald-500/12 via-white to-green-400/8 border-emerald-200/60",
    iconWrap: "bg-gradient-to-br from-emerald-600 to-green-500 shadow-emerald-500/25",
    icon: "text-white",
    value: "text-emerald-800",
    glow: "group-hover:shadow-emerald-500/20",
  },
  absent: {
    card: "from-rose-500/12 via-white to-red-400/8 border-rose-200/60",
    iconWrap: "bg-gradient-to-br from-rose-600 to-red-500 shadow-rose-500/25",
    icon: "text-white",
    value: "text-rose-800",
    glow: "group-hover:shadow-rose-500/20",
  },
  late: {
    card: "from-amber-500/12 via-white to-orange-400/8 border-amber-200/60",
    iconWrap: "bg-gradient-to-br from-amber-500 to-orange-500 shadow-amber-500/25",
    icon: "text-white",
    value: "text-amber-900",
    glow: "group-hover:shadow-amber-500/20",
  },
  permitted: {
    card: "from-cyan-500/12 via-white to-sky-400/8 border-cyan-200/60",
    iconWrap: "bg-gradient-to-br from-cyan-600 to-sky-500 shadow-cyan-500/25",
    icon: "text-white",
    value: "text-cyan-900",
    glow: "group-hover:shadow-cyan-500/20",
  },
  completed: {
    card: "from-teal-500/12 via-white to-emerald-400/8 border-teal-200/60",
    iconWrap: "bg-gradient-to-br from-teal-600 to-emerald-500 shadow-teal-500/25",
    icon: "text-white",
    value: "text-teal-900",
    glow: "group-hover:shadow-teal-500/20",
  },
  ongoing: {
    card: "from-sky-500/12 via-white to-blue-400/8 border-sky-200/60",
    iconWrap: "bg-gradient-to-br from-sky-600 to-blue-500 shadow-sky-500/25",
    icon: "text-white",
    value: "text-sky-900",
    glow: "group-hover:shadow-sky-500/20",
  },
  upcoming: {
    card: "from-fuchsia-500/10 via-white to-purple-400/8 border-fuchsia-200/60",
    iconWrap: "bg-gradient-to-br from-fuchsia-600 to-purple-500 shadow-fuchsia-500/25",
    icon: "text-white",
    value: "text-fuchsia-900",
    glow: "group-hover:shadow-fuchsia-500/20",
  },
  "issue-total": {
    card: "from-slate-600/10 via-white to-slate-400/8 border-slate-200/60",
    iconWrap: "bg-gradient-to-br from-slate-700 to-slate-500 shadow-slate-500/25",
    icon: "text-white",
    value: "text-slate-900",
    glow: "group-hover:shadow-slate-500/20",
  },
  "issue-open": {
    card: "from-blue-500/12 via-white to-sky-400/8 border-blue-200/60",
    iconWrap: "bg-gradient-to-br from-blue-600 to-sky-500 shadow-blue-500/25",
    icon: "text-white",
    value: "text-blue-900",
    glow: "group-hover:shadow-blue-500/20",
  },
  "issue-escalated": {
    card: "from-amber-500/12 via-white to-orange-400/8 border-amber-200/60",
    iconWrap: "bg-gradient-to-br from-amber-500 to-orange-500 shadow-amber-500/25",
    icon: "text-white",
    value: "text-amber-900",
    glow: "group-hover:shadow-amber-500/20",
  },
  "issue-resolved": {
    card: "from-emerald-500/12 via-white to-green-400/8 border-emerald-200/60",
    iconWrap: "bg-gradient-to-br from-emerald-600 to-green-500 shadow-emerald-500/25",
    icon: "text-white",
    value: "text-emerald-800",
    glow: "group-hover:shadow-emerald-500/20",
  },
  "issue-sla": {
    card: "from-rose-500/12 via-white to-red-400/8 border-rose-200/60",
    iconWrap: "bg-gradient-to-br from-rose-600 to-red-500 shadow-rose-500/25",
    icon: "text-white",
    value: "text-rose-800",
    glow: "group-hover:shadow-rose-500/20",
  },
  "issue-closed": {
    card: "from-zinc-500/10 via-white to-neutral-400/8 border-zinc-200/60",
    iconWrap: "bg-gradient-to-br from-zinc-600 to-neutral-500 shadow-zinc-500/25",
    icon: "text-white",
    value: "text-zinc-800",
    glow: "group-hover:shadow-zinc-500/20",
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
        "group relative overflow-hidden rounded-2xl border bg-gradient-to-br p-5",
        "shadow-sm transition-all duration-300 ease-out",
        "hover:-translate-y-1 hover:shadow-lg",
        styles.card,
        styles.glow,
        className
      )}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full bg-white/40 blur-2xl transition-opacity duration-300 group-hover:opacity-80"
      />
      <div className="relative flex flex-col gap-3">
        <div className="flex items-start justify-between gap-3">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-golden-dark/80 leading-tight">
            {title}
          </p>
          <div
            className={cn(
              "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl shadow-md",
              "transition-transform duration-300 group-hover:scale-110",
              styles.iconWrap
            )}
          >
            <Icon className={cn("h-5 w-5", styles.icon)} strokeWidth={2.25} />
          </div>
        </div>
        <p
          className={cn(
            "text-3xl font-bold tabular-nums tracking-tight",
            styles.value
          )}
        >
          {value}
        </p>
        {subtitle && (
          <p className="text-xs text-muted-foreground">{subtitle}</p>
        )}
      </div>
    </div>
  );
}
