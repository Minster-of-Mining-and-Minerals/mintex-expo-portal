"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import type {
  DashboardAttendanceAnalytics,
  DashboardEventAnalytics,
  DashboardScheduleAnalytics,
  DashboardStructureAnalytics,
} from "@/redux/types/dashboard";
import { format } from "date-fns";
import {
  BarChart3,
  Building2,
  LineChart as LineChartIcon,
  PieChart as PieChartIcon,
  TrendingUp,
} from "lucide-react";
import { DashboardChartCard } from "./DashboardChartCard";

const PIE_COLORS = [
  "hsl(142 76% 40%)",
  "hsl(0 72% 55%)",
  "hsl(38 92% 50%)",
  "hsl(199 89% 48%)",
];

const attendancePieConfig = {
  present: { label: "Present", color: "hsl(142 76% 40%)" },
  absent: { label: "Absent", color: "hsl(0 72% 55%)" },
  late: { label: "Late", color: "hsl(38 92% 50%)" },
  permitted: { label: "Permitted", color: "hsl(199 89% 48%)" },
} satisfies ChartConfig;

const tooltipStyle = {
  borderRadius: "12px",
  border: "1px solid hsl(var(--border))",
  boxShadow: "0 10px 40px -10px rgba(9, 76, 129, 0.15)",
  fontSize: "12px",
};

function formatPeriod(value: string) {
  try {
    return format(new Date(value), "MMM yyyy");
  } catch {
    return value;
  }
}

export function AttendancePieChart({
  data,
}: {
  data?: DashboardAttendanceAnalytics;
}) {
  const chartData = data?.chart_attendance_pie ?? [];

  return (
    <DashboardChartCard
      title="Attendance distribution"
      description="Present, absent, late, and permitted absence"
      icon={PieChartIcon}
      isEmpty={chartData.length === 0}
    >
      <ChartContainer config={attendancePieConfig} className="mx-auto h-[300px]">
        <PieChart>
          <Pie
            data={chartData}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="50%"
            innerRadius={55}
            outerRadius={95}
            paddingAngle={2}
            label={({ name, percent }) =>
              `${name} ${(percent * 100).toFixed(0)}%`
            }
          >
            {chartData.map((_, i) => (
              <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
            ))}
          </Pie>
          <ChartTooltip content={<ChartTooltipContent />} />
        </PieChart>
      </ChartContainer>
    </DashboardChartCard>
  );
}

export function ScheduleStatusBarChart({
  data,
}: {
  data?: DashboardScheduleAnalytics;
}) {
  const chartData = data?.chart_schedule_status ?? [];

  return (
    <DashboardChartCard
      title="Session status"
      description="Upcoming, ongoing, and completed sessions"
      icon={BarChart3}
      isEmpty={chartData.length === 0}
      contentClassName="h-[300px]"
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="sessionBar" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#094C81" />
              <stop offset="100%" stopColor="#0ea5e9" />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--muted))" vertical={false} />
          <XAxis dataKey="label" tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} />
          <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} />
          <Tooltip contentStyle={tooltipStyle} />
          <Bar dataKey="count" fill="url(#sessionBar)" radius={[8, 8, 0, 0]} name="Sessions" />
        </BarChart>
      </ResponsiveContainer>
    </DashboardChartCard>
  );
}

export function StructurePerformanceChart({
  data,
}: {
  data?: DashboardStructureAnalytics;
}) {
  const chartData = data?.chart_structure_performance ?? [];

  return (
    <DashboardChartCard
      title="Structure performance"
      description="Attendance by structure (top 12)"
      icon={Building2}
      isEmpty={chartData.length === 0}
      contentClassName="h-[320px]"
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={chartData}
          layout="vertical"
          margin={{ top: 8, right: 16, left: 8, bottom: 0 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--muted))" horizontal={false} />
          <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
          <YAxis
            type="category"
            dataKey="name"
            width={100}
            tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
          />
          <Tooltip contentStyle={tooltipStyle} />
          <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} />
          <Bar dataKey="present" stackId="a" fill="hsl(142 76% 40%)" name="Present" radius={[0, 0, 0, 0]} />
          <Bar dataKey="absent" stackId="a" fill="hsl(0 72% 55%)" name="Absent" />
          <Bar dataKey="late" stackId="a" fill="hsl(38 92% 50%)" name="Late" radius={[0, 4, 4, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </DashboardChartCard>
  );
}

export function AttendanceTrendChart({
  data,
}: {
  data?: DashboardAttendanceAnalytics;
}) {
  const chartData =
    data?.attendance_trend?.map((row) => ({
      ...row,
      periodLabel: formatPeriod(row.period),
    })) ?? [];

  return (
    <DashboardChartCard
      title="Attendance trend"
      description="Monthly attendance by status"
      icon={LineChartIcon}
      isEmpty={chartData.length === 0}
      contentClassName="h-[300px]"
    >
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={chartData} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--muted))" vertical={false} />
          <XAxis dataKey="periodLabel" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
          <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} />
          <Tooltip contentStyle={tooltipStyle} />
          <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} />
          <Line
            type="monotone"
            dataKey="present"
            stroke="hsl(142 76% 40%)"
            strokeWidth={2.5}
            dot={{ r: 3, fill: "hsl(142 76% 40%)" }}
            activeDot={{ r: 5 }}
            name="Present"
          />
          <Line
            type="monotone"
            dataKey="absent"
            stroke="hsl(0 72% 55%)"
            strokeWidth={2.5}
            dot={{ r: 3, fill: "hsl(0 72% 55%)" }}
            activeDot={{ r: 5 }}
            name="Absent"
          />
          <Line
            type="monotone"
            dataKey="late"
            stroke="hsl(38 92% 50%)"
            strokeWidth={2.5}
            dot={{ r: 3, fill: "hsl(38 92% 50%)" }}
            activeDot={{ r: 5 }}
            name="Late"
          />
        </LineChart>
      </ResponsiveContainer>
    </DashboardChartCard>
  );
}

export function EventsOverTimeChart({
  data,
}: {
  data?: DashboardEventAnalytics;
}) {
  const chartData =
    data?.events_over_time?.map((row) => ({
      ...row,
      periodLabel: formatPeriod(row.period),
    })) ?? [];

  return (
    <DashboardChartCard
      title="Events created over time"
      description="Monthly new events"
      icon={TrendingUp}
      isEmpty={chartData.length === 0}
      contentClassName="h-[280px] md:col-span-2"
      className="md:col-span-2"
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="eventsBar" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#094C81" />
              <stop offset="100%" stopColor="#38bdf8" />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--muted))" vertical={false} />
          <XAxis dataKey="periodLabel" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
          <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} />
          <Tooltip contentStyle={tooltipStyle} />
          <Bar dataKey="count" fill="url(#eventsBar)" name="Events" radius={[8, 8, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </DashboardChartCard>
  );
}
