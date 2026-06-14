"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { Users } from "lucide-react";

type AttendanceFilter = "all" | "PRESENT" | "ABSENT" | "LATE";

type Props = {
  activeFilter: string;
  filteredTotal: number;
  counts: {
    all: number;
    PRESENT: number;
    ABSENT: number;
    LATE: number;
  };
  permissionFilter?: string;
  isLoading?: boolean;
};

const FILTER_LABELS: Record<AttendanceFilter, string> = {
  all: "All statuses",
  PRESENT: "Present",
  ABSENT: "Absent",
  LATE: "Late",
};

const STATUS_STYLES: Record<
  AttendanceFilter,
  {
    bar: string;
    barGlow: string;
    track: string;
    rowBg: string;
    rowBorder: string;
    activeRow: string;
    dot: string;
    value: string;
  }
> = {
  all: {
    bar: "bg-[#094C81]",
    barGlow: "shadow-[0_0_8px_rgba(9,76,129,0.45)]",
    track: "bg-[#094C81]/12",
    rowBg: "bg-[#094C81]/[0.04]",
    rowBorder: "border-[#094C81]/15",
    activeRow: "border-[#094C81]/35 bg-[#094C81]/10 ring-1 ring-[#094C81]/20",
    dot: "bg-[#094C81]",
    value: "text-[#094C81]",
  },
  PRESENT: {
    bar: "bg-emerald-500",
    barGlow: "shadow-[0_0_8px_rgba(16,185,129,0.45)]",
    track: "bg-emerald-100",
    rowBg: "bg-emerald-50/70",
    rowBorder: "border-emerald-200/70",
    activeRow: "border-emerald-400/60 bg-emerald-50 ring-1 ring-emerald-200/80",
    dot: "bg-emerald-500",
    value: "text-emerald-800",
  },
  ABSENT: {
    bar: "bg-red-500",
    barGlow: "shadow-[0_0_8px_rgba(239,68,68,0.4)]",
    track: "bg-red-100",
    rowBg: "bg-red-50/70",
    rowBorder: "border-red-200/70",
    activeRow: "border-red-400/60 bg-red-50 ring-1 ring-red-200/80",
    dot: "bg-red-500",
    value: "text-red-800",
  },
  LATE: {
    bar: "bg-amber-500",
    barGlow: "shadow-[0_0_8px_rgba(245,158,11,0.45)]",
    track: "bg-amber-100",
    rowBg: "bg-amber-50/70",
    rowBorder: "border-amber-200/70",
    activeRow: "border-amber-400/60 bg-amber-50 ring-1 ring-amber-200/80",
    dot: "bg-amber-500",
    value: "text-amber-900",
  },
};

function resolveActiveLabel(
  activeFilter: string,
  permissionFilter?: string
): string {
  if (permissionFilter === "permitted") return "Permitted absence";
  if (permissionFilter === "not_permitted") return "Not permitted absence";
  if (activeFilter in FILTER_LABELS) {
    return FILTER_LABELS[activeFilter as AttendanceFilter];
  }
  return "All statuses";
}

function barPercent(value: number, total: number): number {
  if (total <= 0 || value <= 0) return 0;
  return Math.min(100, Math.round((value / total) * 100));
}

export function ParticipantAttendanceSummaryCard({
  activeFilter,
  filteredTotal,
  counts,
  permissionFilter = "all",
  isLoading,
}: Props) {
  const activeLabel = resolveActiveLabel(activeFilter, permissionFilter);

  const breakdown: { key: AttendanceFilter; label: string; value: number }[] = [
    { key: "all", label: "All", value: counts.all },
    { key: "PRESENT", label: "Present", value: counts.PRESENT },
    { key: "ABSENT", label: "Absent", value: counts.ABSENT },
    { key: "LATE", label: "Late", value: counts.LATE },
  ];

  const activeKey =
    activeFilter === "PRESENT" ||
    activeFilter === "ABSENT" ||
    activeFilter === "LATE"
      ? activeFilter
      : "all";

  const activeStyles = STATUS_STYLES[activeKey];

  return (
    <Card className="w-full lg:w-56 xl:w-64 shrink-0 border-[#094C81]/15 shadow-sm">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-semibold text-[#073954] flex items-center gap-2">
          <Users className="h-4 w-4 text-[#094C81]" />
          Attendance total
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div
          className={cn(
            "rounded-xl border px-4 py-5 text-center transition-colors",
            activeStyles.rowBg,
            activeStyles.rowBorder
          )}
        >
          {isLoading ? (
            <Skeleton className="h-10 w-20 mx-auto mb-2" />
          ) : (
            <p className={cn("text-4xl font-bold tabular-nums", activeStyles.value)}>
              {filteredTotal}
            </p>
          )}
          <p className="mt-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
            {activeLabel}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            users matching current filters
          </p>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            By status
          </p>
          {breakdown.map((row) => {
            const styles = STATUS_STYLES[row.key];
            const isActive = row.key === activeKey && permissionFilter === "all";
            const pct =
              row.key === "all"
                ? counts.all > 0
                  ? 100
                  : 0
                : barPercent(row.value, counts.all);

            return (
              <div
                key={row.key}
                className={cn(
                  "overflow-hidden rounded-lg border transition-colors",
                  isActive ? styles.activeRow : cn(styles.rowBg, styles.rowBorder)
                )}
              >
                <div className="flex items-center justify-between gap-2 px-3 py-2 text-sm">
                  <span className="flex items-center gap-2 text-gray-700 min-w-0">
                    <span
                      className={cn("h-2 w-2 shrink-0 rounded-full", styles.dot)}
                      aria-hidden
                    />
                    <span className={cn(isActive && "font-medium")}>{row.label}</span>
                  </span>
                  {isLoading ? (
                    <Skeleton className="h-4 w-8 shrink-0" />
                  ) : (
                    <span
                      className={cn(
                        "tabular-nums font-semibold shrink-0",
                        styles.value
                      )}
                    >
                      {row.value}
                    </span>
                  )}
                </div>
                <div className={cn("h-1.5 w-full", styles.track)}>
                  {isLoading ? (
                    <Skeleton className="h-full w-full rounded-none" />
                  ) : (
                    <div
                      className={cn(
                        "h-full rounded-r-full transition-all duration-500 ease-out",
                        styles.bar,
                        pct > 0 && styles.barGlow
                      )}
                      style={{ width: `${pct}%` }}
                      role="presentation"
                      aria-hidden
                    />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
