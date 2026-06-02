import type { IssueDashboardStats } from "./issue";

export interface DashboardFilters {
  structure_id?: string;
  include_children?: boolean;
  event_id?: string;
  schedule_id?: string;
  date_from?: string;
  date_to?: string;
  attendance_status?: string;
  issue_status?: string;
  issue_category_id?: string;
  issue_priority_id?: string;
}

export interface DashboardOverview {
  total_events: number;
  active_events: number;
  total_schedules: number;
  total_users: number;
  total_structures: number;
  total_present: number;
  total_absent: number;
  total_late: number;
  total_permitted_absence: number;
  schedules_completed: number;
  schedules_ongoing: number;
  schedules_upcoming: number;
  schedules_cancelled: number;
  attendance_total: number;
}

export interface DashboardEventAnalytics {
  total_events: number;
  active_events: number;
  inactive_events: number;
  events_per_structure: { structure_id: string; name: string; count: number }[];
  events_over_time: { period: string; count: number }[];
}

export interface DashboardScheduleAnalytics {
  total_schedules: number;
  by_status: Record<string, number>;
  attendance_by_schedule: {
    schedule_id: string;
    title: string | null;
    status: string;
    start_date: string;
    end_date: string;
    present: number;
    total_participants: number;
    attendance_rate: number;
  }[];
  chart_schedule_status: { status: string; label: string; count: number }[];
}

export interface DashboardAttendanceAnalytics {
  counts: {
    present: number;
    absent: number;
    late: number;
    permitted_absence: number;
  };
  percentages: {
    present: number;
    absent: number;
    late: number;
    permitted_absence: number;
  };
  chart_attendance_pie: { name: string; value: number; key: string }[];
  attendance_trend: {
    period: string;
    present: number;
    absent: number;
    late: number;
  }[];
  by_event: {
    event_id: string;
    title: string;
    present: number;
    absent: number;
    late: number;
  }[];
}

export interface DashboardUserAnalytics {
  total_users: number;
  users_per_structure: { structure_id: string; name: string; count: number }[];
  top_present: { user_id: string; full_name: string; count: number }[];
  top_absent: { user_id: string; full_name: string; count: number }[];
  top_late: { user_id: string; full_name: string; count: number }[];
}

export interface DashboardStructureAnalytics {
  structures: {
    structure_id: string;
    name: string;
    user_count: number;
    event_count: number;
    schedule_count: number;
    present: number;
    absent: number;
    late: number;
    permitted_absence: number;
    presence_rate: number;
    absence_rate: number;
  }[];
  chart_structure_performance: {
    name: string;
    present: number;
    absent: number;
    late: number;
    presence_rate: number;
  }[];
}

export type DashboardIssueAnalytics = IssueDashboardStats;
