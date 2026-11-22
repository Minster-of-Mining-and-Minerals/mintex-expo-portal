"use client";

import { LucideIcon } from "lucide-react";
import { KpiTile, type KpiTone } from "@/components/common/KpiTile";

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

/** Variant → design-system tone (status colours only where the number is a status). */
const variantTone: Record<DashboardStatVariant, KpiTone> = {
  events: "default",
  sessions: "default",
  users: "default",
  structures: "default",
  present: "success",
  absent: "danger",
  completed: "success",
  ongoing: "info",
  upcoming: "default",
  "issue-total": "default",
  "issue-open": "info",
  "issue-escalated": "warning",
  "issue-resolved": "success",
  "issue-sla": "danger",
  "issue-closed": "default",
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
  icon,
  variant = "events",
  subtitle,
  className,
}: DashboardStatCardProps) {
  return (
    <KpiTile
      label={title}
      value={value}
      note={subtitle}
      icon={icon}
      tone={variantTone[variant]}
      className={className}
    />
  );
}
