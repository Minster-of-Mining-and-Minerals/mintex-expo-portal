import { baseApi } from "../baseApi";
import type {
  DashboardAttendanceAnalytics,
  DashboardEventAnalytics,
  DashboardFilters,
  DashboardOverview,
  DashboardScheduleAnalytics,
  DashboardStructureAnalytics,
  DashboardUserAnalytics,
  DashboardIssueAnalytics,
} from "../types/dashboard";

function buildParams(filters?: DashboardFilters) {
  if (!filters) return undefined;
  const params: Record<string, string> = {};
  if (filters.structure_id) params.structure_id = filters.structure_id;
  if (filters.include_children === false) params.include_children = "false";
  if (filters.event_id) params.event_id = filters.event_id;
  if (filters.schedule_id) params.schedule_id = filters.schedule_id;
  if (filters.date_from) params.date_from = filters.date_from;
  if (filters.date_to) params.date_to = filters.date_to;
  if (filters.attendance_status) params.attendance_status = filters.attendance_status;
  if (filters.issue_status) params.issue_status = filters.issue_status;
  if (filters.issue_category_id) params.issue_category_id = filters.issue_category_id;
  if (filters.issue_priority_id) params.issue_priority_id = filters.issue_priority_id;
  return params;
}

export const dashboardApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getDashboardOverview: builder.query<DashboardOverview, DashboardFilters | void>({
      query: (filters) => ({
        url: "/dashboard/overview",
        params: buildParams(filters ?? undefined),
      }),
      transformResponse: (r: { data: DashboardOverview }) => r.data,
      providesTags: ["Dashboard"],
    }),
    getDashboardEvents: builder.query<DashboardEventAnalytics, DashboardFilters | void>({
      query: (filters) => ({
        url: "/dashboard/events",
        params: buildParams(filters ?? undefined),
      }),
      transformResponse: (r: { data: DashboardEventAnalytics }) => r.data,
      providesTags: ["Dashboard"],
    }),
    getDashboardSchedules: builder.query<
      DashboardScheduleAnalytics,
      DashboardFilters | void
    >({
      query: (filters) => ({
        url: "/dashboard/schedules",
        params: buildParams(filters ?? undefined),
      }),
      transformResponse: (r: { data: DashboardScheduleAnalytics }) => r.data,
      providesTags: ["Dashboard"],
    }),
    getDashboardAttendance: builder.query<
      DashboardAttendanceAnalytics,
      DashboardFilters | void
    >({
      query: (filters) => ({
        url: "/dashboard/attendance",
        params: buildParams(filters ?? undefined),
      }),
      transformResponse: (r: { data: DashboardAttendanceAnalytics }) => r.data,
      providesTags: ["Dashboard"],
    }),
    getDashboardUsers: builder.query<DashboardUserAnalytics, DashboardFilters | void>({
      query: (filters) => ({
        url: "/dashboard/users",
        params: buildParams(filters ?? undefined),
      }),
      transformResponse: (r: { data: DashboardUserAnalytics }) => r.data,
      providesTags: ["Dashboard"],
    }),
    getDashboardStructures: builder.query<
      DashboardStructureAnalytics,
      DashboardFilters | void
    >({
      query: (filters) => ({
        url: "/dashboard/structures",
        params: buildParams(filters ?? undefined),
      }),
      transformResponse: (r: { data: DashboardStructureAnalytics }) => r.data,
      providesTags: ["Dashboard"],
    }),
    getDashboardIssues: builder.query<
      DashboardIssueAnalytics,
      DashboardFilters | void
    >({
      query: (filters) => ({
        url: "/dashboard/issues",
        params: buildParams(filters ?? undefined),
      }),
      transformResponse: (r: { data: DashboardIssueAnalytics }) => r.data,
      providesTags: ["Dashboard", "IssueDashboard"],
    }),
  }),
});

export const {
  useGetDashboardOverviewQuery,
  useGetDashboardEventsQuery,
  useGetDashboardSchedulesQuery,
  useGetDashboardAttendanceQuery,
  useGetDashboardUsersQuery,
  useGetDashboardStructuresQuery,
  useGetDashboardIssuesQuery,
} = dashboardApi;
