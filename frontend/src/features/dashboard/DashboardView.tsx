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
} from "./DashboardCharts";
import {
  useGetDashboardOverviewQuery,
  useGetDashboardEventsQuery,
  useGetDashboardSchedulesQuery,
  useGetDashboardAttendanceQuery,
  useGetDashboardUsersQuery,
} from "@/redux/api/dashboardApi";
import type { DashboardFilters } from "@/redux/types/dashboard";

import { useGetEventsQuery } from "@/redux/api/eventApi";
import { useGetSchedulesQuery } from "@/redux/api/eventScheduleApi";
import { LIST_ALL_PARAMS } from "@/redux/utils/paginatedResponse";
import type { EventSchedule } from "@/redux/types/event";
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


function FilterCard({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <Card className="w-full overflow-hidden rounded-2xl border border-golden-classic/20 bg-[#0D1F3C]/90 shadow-xl backdrop-blur-sm transition-all hover:border-golden-classic/40">
      <CardHeader className="border-b border-golden-classic/15 bg-transparent pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-golden-classic/40 bg-golden-classic/15 text-golden-classic shadow-sm">
            <Filter className="h-4 w-4" />
          </div>
          <CardTitle className="text-base font-semibold text-golden-classic">
            {title}
          </CardTitle>
        </div>
      </CardHeader>
      <CardContent className="pt-5">{children}</CardContent>
    </Card>
  );
}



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
    <div className="rounded-2xl border border-golden-classic/20 bg-[#0D1F3C]/90 p-5 shadow-sm">
      <div className="flex justify-between gap-3">
        <Skeleton className="h-3 w-20 bg-white/10" />
        <Skeleton className="h-10 w-10 rounded-xl bg-white/10" />
      </div>
      <Skeleton className="mt-4 h-8 w-16 bg-white/10" />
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
    <div className="flex items-center gap-3 w-full">
      {Icon && (
        <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-golden-classic/40 bg-golden-classic/15 text-golden-classic shadow-sm">
          <Icon className="h-4 w-4" />
        </div>
      )}
      <div>
        <h2 className="text-lg font-bold text-golden-classic tracking-tight">
          {title}
        </h2>
        {description && (
          <p className="text-sm text-amber-100/70 font-medium">{description}</p>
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
    <Card className="overflow-hidden rounded-2xl border border-golden-classic/20 bg-[#0D1F3C]/90 shadow-xl backdrop-blur-sm transition-all duration-300 hover:shadow-2xl hover:border-golden-classic/50">
      <CardHeader className="border-b border-golden-classic/15 bg-transparent pb-4">
        <div className="flex items-start gap-3">
          <div
            className={cn(
              "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg shadow-sm border",
              isPresent
                ? "border-emerald-500/40 bg-emerald-500/20 text-emerald-400"
                : "border-rose-500/40 bg-rose-500/20 text-rose-400"
            )}
          >
            {isPresent ? (
              <Trophy className="h-4 w-4" />
            ) : (
              <AlertCircle className="h-4 w-4" />
            )}
          </div>
          <div>
            <CardTitle className="text-base font-semibold text-golden-classic">
              {title}
            </CardTitle>
            {description && (
              <p className="text-xs text-amber-100/80 mt-0.5 font-medium">{description}</p>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent className="pt-4">
        {items.length === 0 ? (
          <p className="py-8 text-center text-sm text-amber-200/50 font-medium">{emptyLabel}</p>
        ) : (
          <ul className="space-y-2">
            {items.map((u, index) => (
              <li
                key={u.user_id}
                className="flex items-center justify-between gap-3 rounded-xl border border-golden-classic/15 bg-white/5 px-3 py-2.5 transition-colors hover:border-golden-classic/50 hover:bg-golden-classic/10 group"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className={cn(
                      "flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold border",
                      index === 0
                        ? isPresent
                          ? "border-emerald-500/40 bg-emerald-500/20 text-emerald-400"
                          : "border-rose-500/40 bg-rose-500/20 text-rose-400"
                        : "border-golden-classic/20 bg-golden-classic/10 text-golden-classic"
                    )}
                  >
                    {index + 1}
                  </span>
                  <span className="truncate text-sm font-medium text-amber-100 group-hover:text-golden-classic transition-colors">{u.full_name}</span>
                </div>
                <span
                  className={cn(
                    "shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums border",
                    isPresent
                      ? "border-emerald-500/40 bg-emerald-500/20 text-emerald-400"
                      : "border-rose-500/40 bg-rose-500/20 text-rose-400"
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

  const [eventId, setEventId] = useState<string>("all");
  const [scheduleId, setScheduleId] = useState<string>("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [attendanceStatus, setAttendanceStatus] = useState<string>("all");
  const [analyticsTab, setAnalyticsTab] = useState<"events">("events");

  const eventListParams = useMemo(
    () => ({
      ...LIST_ALL_PARAMS,
    }),
    []
  );

  const { data: eventsResponse } = useGetEventsQuery(eventListParams, {
    skip: !canView,
  });

  const eventOptions = useMemo(() => {
    return eventsResponse?.data ?? [];
  }, [eventsResponse?.data]);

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

  const filters = useMemo(
    () => ({
      ...(eventId !== "all" ? { event_id: eventId } : {}),
      ...(scheduleId !== "all" ? { schedule_id: scheduleId } : {}),
      ...(dateFrom ? { date_from: dateFrom } : {}),
      ...(dateTo ? { date_to: dateTo } : {}),
      ...(attendanceStatus !== "all"
        ? { attendance_status: attendanceStatus }
        : {}),
    }),
    [
      eventId,
      scheduleId,
      dateFrom,
      dateTo,
      attendanceStatus,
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


  const isLoading =
    loadingOverview ||
    loadingEvents ||
    loadingSchedules ||
    loadingAttendance ||
    loadingUsers;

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
          className: "from-emerald-500/20 to-emerald-500/5 border-emerald-500/30 text-emerald-400",
        },
        {
          label: "Absent",
          value: attendance.counts.absent,
          pct: attendance.percentages.absent,
          className: "from-rose-500/20 to-rose-500/5 border-rose-500/30 text-rose-400",
        },
      ]
    : [];

  const analyticsDescription = "Event management statistics, attendance analytics, and session health for your filtered scope.";

  return (
    <main className="w-full flex-1 space-y-8 pb-8">
      <Tabs
        value="events"
        className="w-full space-y-8"
      >
        {/* Hero header with analytics tabs */}
        <div className="w-full relative overflow-hidden rounded-2xl border border-golden-classic/20 bg-[#0D1F3C]/95 px-6 py-8 shadow-xl backdrop-blur">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                "radial-gradient(ellipse at 0% 0%, hsl(45,100%,50%,0.25) 0, transparent 60%)",
            }}
          />
          <div className="relative flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold uppercase tracking-widest text-golden-classic">
                Analytics overview
              </p>
              <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-golden-classic md:text-3xl">
                {dashboardTitle}
              </h1>
              <p className="mt-2 text-sm text-amber-100/90 font-medium md:text-base leading-relaxed">
                {analyticsDescription}
              </p>
            </div>
          </div>
        </div>

      <TabsContent value="events" className="w-full mt-0 space-y-8">
      <FilterCard title="Event filters">
        <div className="w-full grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
          {showEventFilter && (
            <div className="space-y-2">
              <Label className="text-golden-classic font-semibold text-xs uppercase tracking-wide">
                Event
              </Label>
              <Select value={eventId} onValueChange={setEventId}>
                <SelectTrigger className="w-full bg-[#0D1F3C] border-golden-classic/30 text-golden-classic hover:border-golden-classic hover:bg-golden-classic/10 hover:text-golden-classic focus-visible:border-golden-classic focus-visible:ring-golden-classic/40 transition-colors">
                  <SelectValue placeholder="All events" />
                </SelectTrigger>
                <SelectContent className="bg-[#0D1F3C] border-golden-classic/30 text-golden-classic">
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
              <Label className="text-golden-classic font-semibold text-xs uppercase tracking-wide">
                Session
              </Label>
              <Select value={scheduleId} onValueChange={setScheduleId}>
                <SelectTrigger className="w-full bg-[#0D1F3C] border-golden-classic/30 text-golden-classic hover:border-golden-classic hover:bg-golden-classic/10 hover:text-golden-classic focus-visible:border-golden-classic focus-visible:ring-golden-classic/40 transition-colors">
                  <SelectValue placeholder="All sessions" />
                </SelectTrigger>
                <SelectContent className="bg-[#0D1F3C] border-golden-classic/30 text-golden-classic">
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
            <Label className="text-golden-classic font-semibold text-xs uppercase tracking-wide">
              From date
            </Label>
            <Input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="w-full bg-[#0D1F3C] border-golden-classic/30 text-golden-classic hover:border-golden-classic hover:bg-golden-classic/10 focus-visible:border-golden-classic focus-visible:ring-golden-classic/40 [color-scheme:dark] transition-colors"
            />
          </div>
          <div className="space-y-2">
            <Label className="text-golden-classic font-semibold text-xs uppercase tracking-wide">
              To date
            </Label>
            <Input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="w-full bg-[#0D1F3C] border-golden-classic/30 text-golden-classic hover:border-golden-classic hover:bg-golden-classic/10 focus-visible:border-golden-classic focus-visible:ring-golden-classic/40 [color-scheme:dark] transition-colors"
            />
          </div>
          <div className="space-y-2">
            <Label className="text-golden-classic font-semibold text-xs uppercase tracking-wide">
              Attendance status
            </Label>
            <Select value={attendanceStatus} onValueChange={setAttendanceStatus}>
              <SelectTrigger className="w-full bg-[#0D1F3C] border-golden-classic/30 text-golden-classic hover:border-golden-classic hover:bg-golden-classic/10 hover:text-golden-classic focus-visible:border-golden-classic focus-visible:ring-golden-classic/40 transition-colors">
                <SelectValue placeholder="All" />
              </SelectTrigger>
              <SelectContent className="bg-[#0D1F3C] border-golden-classic/30 text-golden-classic">
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="PRESENT">Present</SelectItem>
                <SelectItem value="ABSENT">Absent</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </FilterCard>

      {/* Key metrics */}
      <section className="w-full space-y-4">
        <SectionHeading
          title="Key metrics"
          description="Overview of events, sessions, and attendance"
          icon={LayoutGrid}
        />
        {loadingOverview ? (
          <div className="w-full grid gap-4 grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {Array.from({ length: 11 }).map((_, i) => (
              <StatCardSkeleton key={i} />
            ))}
          </div>
        ) : (
          <div className="w-full grid gap-4 grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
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
      <section className="w-full space-y-4">
        <SectionHeading
          title="Analytics"
          description="Charts and trends from your filtered data"
          icon={BarChart3}
        />
        <div className="w-full grid gap-5 md:grid-cols-2">
          <AttendancePieChart data={attendance} />
          <ScheduleStatusBarChart data={schedules} />
          <AttendanceTrendChart data={attendance} />
          {/* <EventsOverTimeChart data={events} /> */}
        </div>
      </section>

      {/* Leaderboards */}
      <section className="w-full space-y-4">
        <SectionHeading
          title="People insights"
          description="Top attendees and frequent absences"
          icon={Users}
        />
        <div className="w-full grid gap-5 md:grid-cols-2">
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
        <section className="w-full space-y-4">
          <SectionHeading
            title="Attendance summary"
            description="Breakdown with percentages"
            icon={ClipboardCheck}
          />
          <div className="w-full grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {summaryMetrics.map((m) => (
              <div
                key={m.label}
                className={cn(
                  "rounded-2xl border border-golden-classic/20 bg-[#0D1F3C]/90 backdrop-blur p-5 shadow-xl transition-all duration-300 hover:-translate-y-1 hover:border-golden-classic/60 hover:shadow-2xl",
                  m.className
                )}
              >
                <p className="text-xs font-semibold uppercase tracking-wide text-golden-classic">
                  {m.label}
                </p>
                <p className="mt-2 text-2xl font-bold tabular-nums text-golden-classic">
                  {fmt(m.value)}
                </p>
                <p className="mt-1 text-sm font-semibold text-amber-100">
                  {m.pct}%
                </p>
              </div>
            ))}
          </div>
        </section>
      )}
      </TabsContent>


      </Tabs>
    </main>
  );
}
