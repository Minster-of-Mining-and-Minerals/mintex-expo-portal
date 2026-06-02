"use client";

import { useEffect, useMemo, useState, type ComponentType, type ReactNode } from "react";
import {
  Calendar,
  CalendarCheck,
  CalendarClock,
  ClipboardCheck,
  Clock,
  Filter,
  LayoutGrid,
  Users,
  UserX,
  UserCheck,
  Building2,
  PartyPopper,
  BarChart3,
  Trophy,
  AlertCircle,
} from "lucide-react";
import { DashboardStatCard } from "./DashboardStatCard";
import {
  AttendancePieChart,
  AttendanceTrendChart,
  ScheduleStatusBarChart,
  StructurePerformanceChart,
} from "./DashboardCharts";
import {
  useGetDashboardOverviewQuery,
  useGetDashboardEventsQuery,
  useGetDashboardSchedulesQuery,
  useGetDashboardAttendanceQuery,
  useGetDashboardUsersQuery,
  useGetDashboardStructuresQuery,
  useGetDashboardIssuesQuery,
} from "@/redux/api/dashboardApi";
import { DashboardIssueSection } from "./DashboardIssueSection";
import type { DashboardFilters } from "@/redux/types/dashboard";
import { useGetStructuresQuery } from "@/redux/api/structureApi";
import { useGetEventsQuery } from "@/redux/api/eventApi";
import { useGetSchedulesQuery } from "@/redux/api/eventScheduleApi";
import { useGetIssueCategoriesQuery } from "@/redux/api/issueCategoryApi";
import { useGetPrioritiesQuery } from "@/redux/api/issuePriorityApi";
import { LIST_ALL_PARAMS } from "@/redux/utils/paginatedResponse";
import type { EventSchedule } from "@/redux/types/event";
import type { IssueStatus } from "@/redux/types/issue";
import { format } from "date-fns";
import { Skeleton } from "@/components/ui/skeleton";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/hooks/use-auth";
import Loading01 from "@/features/template/component/Loading/Loading01";
import { cn } from "@/lib/utils";
import { useLocale } from "next-intl";
import { getDashboardProductName } from "@/lib/organizationBranding";

function IncludeChildrenToggle({
  id,
  checked,
  onCheckedChange,
  disabled,
}: {
  id: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <div className="space-y-2">
      <Label
        htmlFor={id}
        className="text-golden-dark text-xs font-semibold uppercase tracking-wide"
      >
        Include child structures
      </Label>
      <div className="flex h-10 items-center gap-3 rounded-md border border-input bg-background/80 px-3 transition-colors hover:bg-muted/50">
        <Switch
          id={id}
          checked={checked}
          onCheckedChange={onCheckedChange}
          disabled={disabled}
        />
        <span className="text-sm font-medium text-muted-foreground">
          {disabled ? "Select a structure first" : checked ? "On" : "Off"}
        </span>
      </div>
    </div>
  );
}

function FilterCard({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <Card className="overflow-hidden rounded-2xl border border-white/60 bg-white/80 shadow-md backdrop-blur-sm">
      <CardHeader className="border-b border-muted/40 bg-gradient-to-r from-muted/30 to-transparent pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-[#094C81] to-[#0ea5e9] shadow-sm">
            <Filter className="h-4 w-4 text-white" />
          </div>
          <CardTitle className="text-base font-semibold text-golden-dark">
            {title}
          </CardTitle>
        </div>
      </CardHeader>
      <CardContent className="pt-5">{children}</CardContent>
    </Card>
  );
}

const COMPLAINT_STATUS_OPTIONS: { label: string; value: IssueStatus }[] = [
  { label: "Open", value: "OPEN" },
  { label: "Pending", value: "PENDING" },
  { label: "In progress", value: "IN_PROGRESS" },
  { label: "Assigned", value: "ASSIGNED" },
  { label: "Escalated", value: "ESCALATED" },
  { label: "Resolved", value: "RESOLVED" },
  { label: "Reopened", value: "REOPENED" },
  { label: "Closed", value: "CLOSED" },
];

function scheduleLabel(schedule: EventSchedule) {
  if (schedule.title?.trim()) return schedule.title;
  try {
    return format(new Date(schedule.start_date), "MMM d, yyyy · h:mm a");
  } catch {
    return `Session ${schedule.schedule_id.slice(0, 8)}`;
  }
}

function StatCardSkeleton() {
  return (
    <div className="rounded-2xl border bg-gradient-to-br from-muted/40 to-white p-5 shadow-sm">
      <div className="flex justify-between gap-3">
        <Skeleton className="h-3 w-20" />
        <Skeleton className="h-10 w-10 rounded-xl" />
      </div>
      <Skeleton className="mt-4 h-8 w-16" />
    </div>
  );
}

function SectionHeading({
  title,
  description,
  icon: Icon,
}: {
  title: string;
  description?: string;
  icon?: ComponentType<{ className?: string }>;
}) {
  return (
    <div className="flex items-center gap-3">
      {Icon && (
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#094C81]/10">
          <Icon className="h-4 w-4 text-[#094C81]" />
        </div>
      )}
      <div>
        <h2 className="text-lg font-semibold text-golden-dark tracking-tight">
          {title}
        </h2>
        {description && (
          <p className="text-sm text-muted-foreground">{description}</p>
        )}
      </div>
    </div>
  );
}

function LeaderboardCard({
  title,
  description,
  items,
  variant,
  emptyLabel = "No data yet",
}: {
  title: string;
  description?: string;
  items: { user_id: string; full_name?: string; count: number }[];
  variant: "present" | "absent";
  emptyLabel?: string;
}) {
  const isPresent = variant === "present";

  return (
    <Card className="overflow-hidden rounded-2xl border border-white/60 bg-white/80 shadow-md backdrop-blur-sm transition-all duration-300 hover:shadow-lg">
      <CardHeader className="border-b border-muted/40 bg-gradient-to-r from-muted/30 to-transparent pb-4">
        <div className="flex items-start gap-3">
          <div
            className={cn(
              "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg shadow-sm",
              isPresent
                ? "bg-gradient-to-br from-emerald-600 to-green-500"
                : "bg-gradient-to-br from-rose-600 to-red-500"
            )}
          >
            {isPresent ? (
              <Trophy className="h-4 w-4 text-white" />
            ) : (
              <AlertCircle className="h-4 w-4 text-white" />
            )}
          </div>
          <div>
            <CardTitle className="text-base font-semibold text-golden-dark">
              {title}
            </CardTitle>
            {description && (
              <p className="text-xs text-muted-foreground mt-0.5">{description}</p>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent className="pt-4">
        {items.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">{emptyLabel}</p>
        ) : (
          <ul className="space-y-2">
            {items.map((u, index) => (
              <li
                key={u.user_id}
                className="flex items-center justify-between gap-3 rounded-xl border border-transparent bg-muted/30 px-3 py-2.5 transition-colors hover:border-muted hover:bg-muted/50"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className={cn(
                      "flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                      index === 0
                        ? isPresent
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-rose-100 text-rose-800"
                        : "bg-muted text-muted-foreground"
                    )}
                  >
                    {index + 1}
                  </span>
                  <span className="truncate text-sm font-medium">{u.full_name}</span>
                </div>
                <span
                  className={cn(
                    "shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums",
                    isPresent
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-rose-100 text-rose-800"
                  )}
                >
                  {u.count}
                </span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

export function DashboardView() {
  const locale = useLocale();
  const dashboardTitle = getDashboardProductName(locale);
  const { hasPermission } = useAuth();
  const canView = hasPermission("DASHBOARD:VIEW");
  const canViewIssues = hasPermission("ISSUES:READ");

  const [structureId, setStructureId] = useState<string>("all");
  const [includeChildren, setIncludeChildren] = useState(true);
  const [eventId, setEventId] = useState<string>("all");
  const [scheduleId, setScheduleId] = useState<string>("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [attendanceStatus, setAttendanceStatus] = useState<string>("all");
  const [issueStatus, setIssueStatus] = useState<string>("all");
  const [issueCategoryId, setIssueCategoryId] = useState<string>("all");
  const [issuePriorityId, setIssuePriorityId] = useState<string>("all");
  const [analyticsTab, setAnalyticsTab] = useState<"events" | "issues">("events");

  const eventListParams = useMemo(
    () => ({
      ...LIST_ALL_PARAMS,
      ...(structureId !== "all" ? { structure_id: structureId } : {}),
    }),
    [structureId]
  );

  const { data: eventsResponse } = useGetEventsQuery(eventListParams, {
    skip: !canView,
  });

  const eventOptions = useMemo(() => {
    let list = eventsResponse?.data ?? [];
    if (structureId !== "all" && !includeChildren) {
      list = list.filter((e) => e.structure_id === structureId);
    }
    return list;
  }, [eventsResponse?.data, structureId, includeChildren]);

  const showEventFilter = eventOptions.length > 1;

  const scheduleListParams = useMemo(
    () =>
      eventId !== "all"
        ? { ...LIST_ALL_PARAMS, event_id: eventId }
        : undefined,
    [eventId]
  );

  const { data: schedulesResponse } = useGetSchedulesQuery(scheduleListParams, {
    skip: !canView || eventId === "all",
  });

  const scheduleOptions = useMemo(() => {
    const list = schedulesResponse?.data ?? [];
    return [...list].sort(
      (a, b) =>
        new Date(b.start_date).getTime() - new Date(a.start_date).getTime()
    );
  }, [schedulesResponse?.data]);

  const showScheduleFilter =
    eventId !== "all" && scheduleOptions.length > 0;

  const filterGridClass =
    showEventFilter && showScheduleFilter
      ? "lg:grid-cols-3 xl:grid-cols-7"
      : showEventFilter || showScheduleFilter
        ? "lg:grid-cols-3 xl:grid-cols-6"
        : "lg:grid-cols-5";

  useEffect(() => {
    setEventId("all");
    setScheduleId("all");
  }, [structureId, includeChildren]);

  useEffect(() => {
    if (
      eventId !== "all" &&
      !eventOptions.some((e) => e.event_id === eventId)
    ) {
      setEventId("all");
    }
  }, [eventOptions, eventId]);

  useEffect(() => {
    setScheduleId("all");
  }, [eventId]);

  useEffect(() => {
    if (
      scheduleId !== "all" &&
      !scheduleOptions.some((s) => s.schedule_id === scheduleId)
    ) {
      setScheduleId("all");
    }
  }, [scheduleOptions, scheduleId]);

  const filters: DashboardFilters = useMemo(
    () => ({
      ...(structureId !== "all" ? { structure_id: structureId } : {}),
      include_children: includeChildren,
      ...(eventId !== "all" ? { event_id: eventId } : {}),
      ...(scheduleId !== "all" ? { schedule_id: scheduleId } : {}),
      ...(dateFrom ? { date_from: dateFrom } : {}),
      ...(dateTo ? { date_to: dateTo } : {}),
      ...(attendanceStatus !== "all"
        ? { attendance_status: attendanceStatus }
        : {}),
    }),
    [
      structureId,
      includeChildren,
      eventId,
      scheduleId,
      dateFrom,
      dateTo,
      attendanceStatus,
    ]
  );

  const issueFilters: DashboardFilters = useMemo(
    () => ({
      ...(structureId !== "all" ? { structure_id: structureId } : {}),
      include_children: includeChildren,
      ...(dateFrom ? { date_from: dateFrom } : {}),
      ...(dateTo ? { date_to: dateTo } : {}),
      ...(issueStatus !== "all" ? { issue_status: issueStatus } : {}),
      ...(issueCategoryId !== "all"
        ? { issue_category_id: issueCategoryId }
        : {}),
      ...(issuePriorityId !== "all"
        ? { issue_priority_id: issuePriorityId }
        : {}),
    }),
    [
      structureId,
      includeChildren,
      dateFrom,
      dateTo,
      issueStatus,
      issueCategoryId,
      issuePriorityId,
    ]
  );

  const skip = !canView;

  const { data: overview, isLoading: loadingOverview } =
    useGetDashboardOverviewQuery(filters, { skip });
  const { data: events, isLoading: loadingEvents } = useGetDashboardEventsQuery(
    filters,
    { skip }
  );
  const { data: schedules, isLoading: loadingSchedules } =
    useGetDashboardSchedulesQuery(filters, { skip });
  const { data: attendance, isLoading: loadingAttendance } =
    useGetDashboardAttendanceQuery(filters, { skip });
  const { data: users, isLoading: loadingUsers } = useGetDashboardUsersQuery(
    filters,
    { skip }
  );
  const { data: structures, isLoading: loadingStructures } =
    useGetDashboardStructuresQuery(filters, { skip });

  const { data: issueAnalytics, isLoading: loadingIssues } =
    useGetDashboardIssuesQuery(issueFilters, { skip: skip || !canViewIssues });

  const { data: structuresResponse } = useGetStructuresQuery(LIST_ALL_PARAMS, {
    skip: !canView,
  });
  const { data: issueCategories = [] } = useGetIssueCategoriesQuery(
    { is_active: true },
    { skip: !canViewIssues }
  );
  const { data: issuePriorities = [] } = useGetPrioritiesQuery(
    { is_active: true },
    { skip: !canViewIssues }
  );
  const structureOptions = structuresResponse?.data ?? [];

  const isLoading =
    loadingOverview ||
    loadingEvents ||
    loadingSchedules ||
    loadingAttendance ||
    loadingUsers ||
    loadingStructures;

  if (!canView) {
    return (
      <p className="p-6 text-sm text-gray-600">
        You do not have permission to view the dashboard.
      </p>
    );
  }

  if (isLoading && !overview) {
    return <Loading01 />;
  }

  const fmt = (n?: number) => (n ?? 0).toLocaleString();

  const summaryMetrics = attendance
    ? [
        {
          label: "Present",
          value: attendance.counts.present,
          pct: attendance.percentages.present,
          className: "from-emerald-500/15 to-emerald-500/5 border-emerald-200/50 text-emerald-800",
        },
        {
          label: "Absent",
          value: attendance.counts.absent,
          pct: attendance.percentages.absent,
          className: "from-rose-500/15 to-rose-500/5 border-rose-200/50 text-rose-800",
        },
        {
          label: "Late",
          value: attendance.counts.late,
          pct: attendance.percentages.late,
          className: "from-amber-500/15 to-amber-500/5 border-amber-200/50 text-amber-900",
        },
        {
          label: "Permitted absence",
          value: attendance.counts.permitted_absence,
          pct: attendance.percentages.permitted_absence,
          sub: "% of absent",
          className: "from-cyan-500/15 to-cyan-500/5 border-cyan-200/50 text-cyan-900",
        },
      ]
    : [];

  const analyticsDescription =
    analyticsTab === "issues"
      ? "Complaint escalation health, SLA compliance, and resolution pipeline for your filtered scope."
      : "Event management statistics, attendance analytics, and session health for your filtered scope.";

  return (
    <main className="flex-1 space-y-8 pb-8">
      <Tabs
        value={canViewIssues ? analyticsTab : "events"}
        onValueChange={(v) => {
          if (v === "events" || v === "issues") setAnalyticsTab(v);
        }}
        className="space-y-8"
      >
        {/* Hero header with analytics tabs */}
        <div className="relative overflow-hidden rounded-2xl border border-[#094C81]/10 bg-gradient-to-br from-[#094C81]/8 via-white to-[#0ea5e9]/10 px-6 py-8 shadow-sm">
          <div
            aria-hidden
            className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-[#094C81]/5 blur-3xl"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -bottom-12 -left-12 h-40 w-40 rounded-full bg-[#0ea5e9]/10 blur-3xl"
          />
          <div className="relative flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#094C81]/80">
                Analytics overview
              </p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-golden-dark md:text-3xl">
                {dashboardTitle}
              </h1>
              <p className="mt-2 max-w-2xl text-sm text-muted-foreground md:text-base">
                {analyticsDescription}
              </p>
            </div>
            {canViewIssues && (
              <TabsList className="h-auto shrink-0 gap-1 rounded-xl border border-[#094C81]/15 bg-white/70 p-1 shadow-sm backdrop-blur-sm">
                <TabsTrigger
                  value="events"
                  className="gap-2 rounded-lg px-4 py-2.5 text-sm data-[state=active]:bg-[#094C81] data-[state=active]:text-white data-[state=active]:shadow-md"
                >
                  <PartyPopper className="h-4 w-4" />
                  Events
                </TabsTrigger>
                <TabsTrigger
                  value="issues"
                  className="gap-2 rounded-lg px-4 py-2.5 text-sm data-[state=active]:bg-[#094C81] data-[state=active]:text-white data-[state=active]:shadow-md"
                >
                  <AlertCircle className="h-4 w-4" />
                  Complaints
                </TabsTrigger>
              </TabsList>
            )}
          </div>
        </div>

      <TabsContent value="events" className="mt-0 space-y-8">
      <FilterCard title="Event filters">
        <div className={cn("grid gap-4 sm:grid-cols-2", filterGridClass)}>
          <div className="space-y-2">
            <Label className="text-golden-dark text-xs font-semibold uppercase tracking-wide">
              Structure
            </Label>
            <Select value={structureId} onValueChange={setStructureId}>
              <SelectTrigger className="bg-background/80 transition-colors hover:bg-muted/50">
                <SelectValue placeholder="All structures" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All structures</SelectItem>
                {structureOptions.map((s) => (
                  <SelectItem key={s.structure_id} value={s.structure_id}>
                    {s.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <IncludeChildrenToggle
            id="include-children-events"
            checked={includeChildren}
            onCheckedChange={setIncludeChildren}
            disabled={structureId === "all"}
          />
          {showEventFilter && (
            <div className="space-y-2">
              <Label className="text-golden-dark text-xs font-semibold uppercase tracking-wide">
                Event
              </Label>
              <Select value={eventId} onValueChange={setEventId}>
                <SelectTrigger className="bg-background/80 transition-colors hover:bg-muted/50">
                  <SelectValue placeholder="All events" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All events</SelectItem>
                  {eventOptions.map((e) => (
                    <SelectItem key={e.event_id} value={e.event_id}>
                      {e.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          {showScheduleFilter && (
            <div className="space-y-2">
              <Label className="text-golden-dark text-xs font-semibold uppercase tracking-wide">
                Session
              </Label>
              <Select value={scheduleId} onValueChange={setScheduleId}>
                <SelectTrigger className="bg-background/80 transition-colors hover:bg-muted/50">
                  <SelectValue placeholder="All sessions" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All sessions</SelectItem>
                  {scheduleOptions.map((s) => (
                    <SelectItem key={s.schedule_id} value={s.schedule_id}>
                      {scheduleLabel(s)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          <div className="space-y-2">
            <Label className="text-golden-dark text-xs font-semibold uppercase tracking-wide">
              From date
            </Label>
            <Input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="bg-background/80 transition-colors hover:bg-muted/50"
            />
          </div>
          <div className="space-y-2">
            <Label className="text-golden-dark text-xs font-semibold uppercase tracking-wide">
              To date
            </Label>
            <Input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="bg-background/80 transition-colors hover:bg-muted/50"
            />
          </div>
          <div className="space-y-2">
            <Label className="text-golden-dark text-xs font-semibold uppercase tracking-wide">
              Attendance status
            </Label>
            <Select value={attendanceStatus} onValueChange={setAttendanceStatus}>
              <SelectTrigger className="bg-background/80 transition-colors hover:bg-muted/50">
                <SelectValue placeholder="All" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="PRESENT">Present</SelectItem>
                <SelectItem value="ABSENT">Absent</SelectItem>
                <SelectItem value="LATE">Late</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </FilterCard>

      {/* Key metrics */}
      <section className="space-y-4">
        <SectionHeading
          title="Key metrics"
          description="Overview of events, sessions, and attendance"
          icon={LayoutGrid}
        />
        {loadingOverview ? (
          <div className="grid gap-4 grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {Array.from({ length: 11 }).map((_, i) => (
              <StatCardSkeleton key={i} />
            ))}
          </div>
        ) : (
          <div className="grid gap-4 grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            <DashboardStatCard
              title="Total Events"
              value={fmt(overview?.total_events)}
              icon={PartyPopper}
              variant="events"
            />
            <DashboardStatCard
              title="Total Sessions"
              value={fmt(overview?.total_schedules)}
              icon={Calendar}
              variant="sessions"
            />
            <DashboardStatCard
              title="Total Users"
              value={fmt(overview?.total_users)}
              icon={Users}
              variant="users"
            />
            <DashboardStatCard
              title="Total Structures"
              value={fmt(overview?.total_structures)}
              icon={Building2}
              variant="structures"
            />
            <DashboardStatCard
              title="Present"
              value={fmt(overview?.total_present)}
              icon={UserCheck}
              variant="present"
            />
            <DashboardStatCard
              title="Absent"
              value={fmt(overview?.total_absent)}
              icon={UserX}
              variant="absent"
            />
            <DashboardStatCard
              title="Late"
              value={fmt(overview?.total_late)}
              icon={Clock}
              variant="late"
            />
            <DashboardStatCard
              title="Permitted absence"
              value={fmt(overview?.total_permitted_absence)}
              icon={ClipboardCheck}
              variant="permitted"
            />
            <DashboardStatCard
              title="Completed sessions"
              value={fmt(overview?.schedules_completed)}
              icon={CalendarCheck}
              variant="completed"
            />
            <DashboardStatCard
              title="Ongoing sessions"
              value={fmt(overview?.schedules_ongoing)}
              icon={CalendarClock}
              variant="ongoing"
            />
            <DashboardStatCard
              title="Upcoming sessions"
              value={fmt(overview?.schedules_upcoming)}
              icon={LayoutGrid}
              variant="upcoming"
            />
          </div>
        )}
      </section>

      {/* Charts */}
      <section className="space-y-4">
        <SectionHeading
          title="Analytics"
          description="Charts and trends from your filtered data"
          icon={BarChart3}
        />
        <div className="grid gap-5 md:grid-cols-2">
          <AttendancePieChart data={attendance} />
          <ScheduleStatusBarChart data={schedules} />
          <AttendanceTrendChart data={attendance} />
          <StructurePerformanceChart data={structures} />
          {/* <EventsOverTimeChart data={events} /> */}
        </div>
      </section>

      {/* Leaderboards */}
      <section className="space-y-4">
        <SectionHeading
          title="People insights"
          description="Top attendees and frequent absences"
          icon={Users}
        />
        <div className="grid gap-5 md:grid-cols-2">
          <LeaderboardCard
            title="Top attendees"
            description="Most present check-ins"
            items={users?.top_present ?? []}
            variant="present"
          />
          <LeaderboardCard
            title="Frequently absent"
            description="Highest absence counts"
            items={users?.top_absent ?? []}
            variant="absent"
          />
        </div>
      </section>

      {/* Attendance summary */}
      {attendance && (
        <section className="space-y-4">
          <SectionHeading
            title="Attendance summary"
            description="Breakdown with percentages"
            icon={ClipboardCheck}
          />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {summaryMetrics.map((m) => (
              <div
                key={m.label}
                className={cn(
                  "rounded-2xl border bg-gradient-to-br p-5 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md",
                  m.className
                )}
              >
                <p className="text-xs font-semibold uppercase tracking-wide opacity-80">
                  {m.label}
                </p>
                <p className="mt-2 text-2xl font-bold tabular-nums">
                  {fmt(m.value)}
                </p>
                <p className="mt-1 text-sm font-medium opacity-90">
                  {m.pct}%{m.sub ? ` ${m.sub}` : ""}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}
      </TabsContent>

      {canViewIssues && (
        <TabsContent value="issues" className="mt-0 space-y-8">
          <FilterCard title="Complaint filters">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              <div className="space-y-2">
                <Label className="text-golden-dark text-xs font-semibold uppercase tracking-wide">
                  Structure
                </Label>
                <Select value={structureId} onValueChange={setStructureId}>
                  <SelectTrigger className="bg-background/80 transition-colors hover:bg-muted/50">
                    <SelectValue placeholder="All structures" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All structures</SelectItem>
                    {structureOptions.map((s) => (
                      <SelectItem key={s.structure_id} value={s.structure_id}>
                        {s.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <IncludeChildrenToggle
                id="include-children-complaints"
                checked={includeChildren}
                onCheckedChange={setIncludeChildren}
                disabled={structureId === "all"}
              />
              <div className="space-y-2">
                <Label className="text-golden-dark text-xs font-semibold uppercase tracking-wide">
                  From date
                </Label>
                <Input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="bg-background/80 transition-colors hover:bg-muted/50"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-golden-dark text-xs font-semibold uppercase tracking-wide">
                  To date
                </Label>
                <Input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="bg-background/80 transition-colors hover:bg-muted/50"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-golden-dark text-xs font-semibold uppercase tracking-wide">
                  Status
                </Label>
                <Select value={issueStatus} onValueChange={setIssueStatus}>
                  <SelectTrigger className="bg-background/80 transition-colors hover:bg-muted/50">
                    <SelectValue placeholder="All statuses" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All statuses</SelectItem>
                    {COMPLAINT_STATUS_OPTIONS.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label className="text-golden-dark text-xs font-semibold uppercase tracking-wide">
                  Category
                </Label>
                <Select value={issueCategoryId} onValueChange={setIssueCategoryId}>
                  <SelectTrigger className="bg-background/80 transition-colors hover:bg-muted/50">
                    <SelectValue placeholder="All categories" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All categories</SelectItem>
                    {issueCategories.map((c) => (
                      <SelectItem
                        key={c.issue_category_id}
                        value={c.issue_category_id}
                      >
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label className="text-golden-dark text-xs font-semibold uppercase tracking-wide">
                  Priority
                </Label>
                <Select value={issuePriorityId} onValueChange={setIssuePriorityId}>
                  <SelectTrigger className="bg-background/80 transition-colors hover:bg-muted/50">
                    <SelectValue placeholder="All priorities" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All priorities</SelectItem>
                    {issuePriorities.map((p) => (
                      <SelectItem key={p.priority_id} value={p.priority_id}>
                        {p.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </FilterCard>

          <section className="space-y-4">
            <SectionHeading
              title="Complaint analytics"
              description="Escalation queues, SLA health, and resolution pipeline"
              icon={AlertCircle}
            />
            <DashboardIssueSection
              data={issueAnalytics}
              isLoading={loadingIssues}
              embedded
            />
          </section>
        </TabsContent>
      )}
      </Tabs>
    </main>
  );
}
