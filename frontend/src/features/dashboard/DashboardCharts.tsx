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

/**
 * Chart colours (design system §2) — the one place chart hex values live.
 * Present/absent are status colours, so every chart also gives them a second cue
 * (legend + direct labels, dashed/hollow "Absent" line, 2px gaps between segments).
 */
const CHART = {
  present: "#1B7A3E", // Completed / success
  absent: "#B42318", // Problem
  inProgress: "#E0A23A",
  pending: "#94A3B8",
  primary: "#0B3B5C", // Main series (navy)
  surface: "#FFFFFF",
  grid: "#E2E8F0", // slate-200
  axisText: "#475569", // slate-600
  text: "#0F172A", // slate-900
  cursor: "#F1F5F9", // slate-100
} as const;

/** Fixed order — never cycled by rank. */
const PIE_COLORS = [CHART.present, CHART.absent, CHART.inProgress, CHART.pending];

const attendancePieConfig = {
  present: { label: "Present", color: CHART.present },
  absent: { label: "Absent", color: CHART.absent },
} satisfies ChartConfig;

const tooltipStyle = {
  borderRadius: "8px",
  border: `1px solid ${CHART.grid}`,
  background: CHART.surface,
  color: CHART.text,
  boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)",
  fontSize: "12px",
};

const axisTick = { fontSize: 12, fill: CHART.axisText };
const legendText = (value: string) => (
  <span style={{ color: CHART.axisText, fontSize: 12 }}>{value}</span>
);

function formatPeriod(value: string) {
  try {
    return format(new Date(value), "MMM yyyy");
  } catch {
    return value;
  }
}

type PieLabelProps = {
  x?: number;
  y?: number;
  textAnchor?: string;
  name?: string;
  percent?: number;
};

/** Direct label in text colour (never the series colour). */
function renderPieLabel({ x, y, textAnchor, name, percent }: PieLabelProps) {
  return (
    <text
      x={x}
      y={y}
      textAnchor={textAnchor as "start" | "middle" | "end" | undefined}
      dominantBaseline="central"
      fill={CHART.axisText}
      fontSize={12}
    >
      {`${name} ${((percent ?? 0) * 100).toFixed(0)}%`}
    </text>
  );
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
      description="Present and absent"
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
            paddingAngle={0}
            stroke={CHART.surface}
            strokeWidth={2}
            label={renderPieLabel}
            labelLine={{ stroke: CHART.grid }}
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
          <CartesianGrid strokeDasharray="3 3" stroke={CHART.grid} vertical={false} />
          <XAxis
            dataKey="label"
            tick={axisTick}
            tickLine={false}
            axisLine={{ stroke: CHART.grid }}
          />
          <YAxis
            allowDecimals={false}
            tick={axisTick}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip contentStyle={tooltipStyle} cursor={{ fill: CHART.cursor }} />
          <Bar
            dataKey="count"
            fill={CHART.primary}
            radius={[4, 4, 0, 0]}
            maxBarSize={48}
            name="Sessions"
          />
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
          <CartesianGrid strokeDasharray="3 3" stroke={CHART.grid} horizontal={false} />
          <XAxis
            type="number"
            allowDecimals={false}
            tick={axisTick}
            axisLine={{ stroke: CHART.grid }}
            tickLine={false}
          />
          <YAxis
            type="category"
            dataKey="name"
            width={100}
            tick={axisTick}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip contentStyle={tooltipStyle} cursor={{ fill: CHART.cursor }} />
          <Legend
            wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }}
            formatter={legendText}
          />
          {/* 2px surface gap between stacked segments */}
          <Bar
            dataKey="present"
            stackId="a"
            fill={CHART.present}
            stroke={CHART.surface}
            strokeWidth={2}
            name="Present"
            maxBarSize={24}
          />
          <Bar
            dataKey="absent"
            stackId="a"
            fill={CHART.absent}
            stroke={CHART.surface}
            strokeWidth={2}
            name="Absent"
            radius={[0, 4, 4, 0]}
            maxBarSize={24}
          />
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
          <CartesianGrid strokeDasharray="3 3" stroke={CHART.grid} vertical={false} />
          <XAxis
            dataKey="periodLabel"
            tick={axisTick}
            tickLine={false}
            axisLine={{ stroke: CHART.grid }}
          />
          <YAxis
            allowDecimals={false}
            tick={axisTick}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip contentStyle={tooltipStyle} cursor={{ stroke: CHART.grid }} />
          <Legend
            wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }}
            formatter={legendText}
          />
          <Line
            type="monotone"
            dataKey="present"
            stroke={CHART.present}
            strokeWidth={2}
            dot={{ r: 4, fill: CHART.present, stroke: CHART.surface, strokeWidth: 2 }}
            activeDot={{ r: 5, stroke: CHART.surface, strokeWidth: 2 }}
            name="Present"
          />
          {/* Dashed line + hollow markers: second cue besides colour */}
          <Line
            type="monotone"
            dataKey="absent"
            stroke={CHART.absent}
            strokeWidth={2}
            strokeDasharray="6 4"
            dot={{ r: 4, fill: CHART.surface, stroke: CHART.absent, strokeWidth: 2 }}
            activeDot={{ r: 5, fill: CHART.surface, stroke: CHART.absent, strokeWidth: 2 }}
            name="Absent"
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
          <CartesianGrid strokeDasharray="3 3" stroke={CHART.grid} vertical={false} />
          <XAxis
            dataKey="periodLabel"
            tick={axisTick}
            tickLine={false}
            axisLine={{ stroke: CHART.grid }}
          />
          <YAxis
            allowDecimals={false}
            tick={axisTick}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip contentStyle={tooltipStyle} cursor={{ fill: CHART.cursor }} />
          <Bar
            dataKey="count"
            fill={CHART.primary}
            name="Events"
            radius={[4, 4, 0, 0]}
            maxBarSize={48}
          />
        </BarChart>
      </ResponsiveContainer>
    </DashboardChartCard>
  );
}
