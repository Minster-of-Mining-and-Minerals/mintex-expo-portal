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

  return (
    <Card className="w-full lg:w-56 xl:w-64 shrink-0 border-[#094C81]/15 shadow-sm">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-semibold text-[#073954] flex items-center gap-2">
          <Users className="h-4 w-4 text-[#094C81]" />
          Attendance total
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="rounded-xl bg-[#094C81]/5 border border-[#094C81]/10 px-4 py-5 text-center">
          {isLoading ? (
            <Skeleton className="h-10 w-20 mx-auto mb-2" />
          ) : (
            <p className="text-4xl font-bold tabular-nums text-[#094C81]">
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
            const isActive = row.key === activeKey && permissionFilter === "all";
            return (
              <div
                key={row.key}
                className={cn(
                  "flex items-center justify-between rounded-lg border px-3 py-2 text-sm",
                  isActive
                    ? "border-[#094C81]/30 bg-[#094C81]/5 font-medium"
                    : "border-transparent bg-muted/40"
                )}
              >
                <span className="text-gray-700">{row.label}</span>
                {isLoading ? (
                  <Skeleton className="h-4 w-8" />
                ) : (
                  <span className="tabular-nums text-[#073954]">{row.value}</span>
                )}
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
