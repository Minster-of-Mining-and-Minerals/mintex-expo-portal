"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { IssueDashboardStats } from "@/redux/types/issue";
import { DashboardChartCard } from "./DashboardChartCard";
import { BarChart3, PieChart as PieChartIcon } from "lucide-react";

const STATUS_LABELS: Record<string, string> = {
  OPEN: "Open",
  IN_PROGRESS: "In progress",
  ASSIGNED: "Assigned",
  ESCALATED: "Escalated",
  RESOLVED: "Resolved",
  REOPENED: "Reopened",
  CLOSED: "Closed",
};

const STATUS_COLORS: Record<string, string> = {
  OPEN: "hsl(217 91% 55%)",
  IN_PROGRESS: "hsl(262 83% 58%)",
  ASSIGNED: "hsl(199 89% 48%)",
  ESCALATED: "hsl(38 92% 50%)",
  RESOLVED: "hsl(142 76% 40%)",
  REOPENED: "hsl(280 65% 55%)",
  CLOSED: "hsl(215 16% 47%)",
};

export function IssueStatusBarChart({
  data,
}: {
  data?: IssueDashboardStats;
}) {
  const chartData = (data?.by_status ?? [])
    .filter((s) => s.count > 0)
    .map((s) => ({
      status: STATUS_LABELS[s.status] || s.status,
      count: s.count,
      fill: STATUS_COLORS[s.status] || "hsl(215 16% 47%)",
    }));

  return (
    <DashboardChartCard
      title="Complaints by status"
      description="Distribution across workflow states"
      icon={BarChart3}
    >
      {chartData.length === 0 ? (
        <p className="py-12 text-center text-sm text-muted-foreground">
          No complaints in this scope.
        </p>
      ) : (
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-muted/40" />
            <XAxis
              dataKey="status"
              tick={{ fontSize: 11 }}
              interval={0}
              angle={-25}
              textAnchor="end"
              height={56}
            />
            <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
            <Tooltip
              contentStyle={{
                borderRadius: "12px",
                border: "1px solid hsl(var(--border))",
                fontSize: "12px",
              }}
            />
            <Bar dataKey="count" radius={[6, 6, 0, 0]}>
              {chartData.map((entry, i) => (
                <Cell key={i} fill={entry.fill} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      )}
    </DashboardChartCard>
  );
}

const CATEGORY_COLORS = [
  "hsl(217 91% 55%)",
  "hsl(142 76% 40%)",
  "hsl(38 92% 50%)",
  "hsl(262 83% 58%)",
  "hsl(199 89% 48%)",
  "hsl(280 65% 55%)",
  "hsl(0 72% 51%)",
  "hsl(173 58% 39%)",
];

export function IssueCategoryBarChart({
  data,
}: {
  data?: IssueDashboardStats;
}) {
  const chartData = (data?.by_category ?? [])
    .filter((c) => c.count > 0)
    .map((c, i) => ({
      category: c.name,
      count: c.count,
      fill: CATEGORY_COLORS[i % CATEGORY_COLORS.length],
    }));

  return (
    <DashboardChartCard
      title="Complaints by category"
      description="Volume per complaint category"
      icon={BarChart3}
    >
      {chartData.length === 0 ? (
        <p className="py-12 text-center text-sm text-muted-foreground">
          No category breakdown available.
        </p>
      ) : (
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-muted/40" />
            <XAxis
              dataKey="category"
              tick={{ fontSize: 11 }}
              interval={0}
              angle={-25}
              textAnchor="end"
              height={56}
            />
            <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
            <Tooltip
              contentStyle={{
                borderRadius: "12px",
                border: "1px solid hsl(var(--border))",
                fontSize: "12px",
              }}
            />
            <Bar dataKey="count" radius={[6, 6, 0, 0]}>
              {chartData.map((entry, i) => (
                <Cell key={i} fill={entry.fill} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      )}
    </DashboardChartCard>
  );
}

export function IssuePriorityPieChart({
  data,
}: {
  data?: IssueDashboardStats;
}) {
  const chartData = (data?.by_priority ?? [])
    .filter((p) => p.count > 0)
    .map((p) => ({
      name: p.name,
      value: p.count,
      fill: p.color || "#94a3b8",
    }));

  return (
    <DashboardChartCard
      title="Complaints by priority"
      description="Volume per priority level"
      icon={PieChartIcon}
    >
      {chartData.length === 0 ? (
        <p className="py-12 text-center text-sm text-muted-foreground">
          No priority breakdown available.
        </p>
      ) : (
        <ResponsiveContainer width="100%" height={260}>
          <PieChart>
            <Pie
              data={chartData}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius={52}
              outerRadius={88}
              paddingAngle={2}
            >
              {chartData.map((entry, i) => (
                <Cell key={i} fill={entry.fill} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{
                borderRadius: "12px",
                border: "1px solid hsl(var(--border))",
                fontSize: "12px",
              }}
            />
          </PieChart>
        </ResponsiveContainer>
      )}
    </DashboardChartCard>
  );
}
