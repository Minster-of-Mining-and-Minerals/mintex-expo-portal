import { baseApi } from "../baseApi";
import type { PaginatedResponse, PaginationParams } from "../types/pagination";
import { transformPaginated } from "../utils/paginatedResponse";
import type {
  Issue,
  CreateIssuePayload,
  IssueAssignmentOptions,
  IssueAssignmentType,
  IssueDashboardStats,
  IssueStatus,
  PublicTrackedComplaint,
} from "../types/issue";

export const issueApi = baseApi.injectEndpoints({
  overrideExisting: true,
  endpoints: (builder) => ({
    getIssues: builder.query<
      PaginatedResponse<Issue>,
      {
        structure_id?: string;
        include_children?: boolean;
        structure_scope?: "origin" | "tree" | "assigned";
        department_id?: string;
        status?: IssueStatus;
        priority_id?: string;
        search?: string;
        current_assigned_department_id?: string;
        current_assigned_department_scope?: "exact" | "subtree";
        current_assigned_structure_id?: string;
        raised_by_user_id?: string;
        assigned_to_user_id?: string;
      } & PaginationParams
    >({
      query: (params) => ({
        url: "/issues",
        params: {
          ...params,
          ...(params?.include_children === false
            ? { include_children: "false" }
            : params?.structure_id
              ? { include_children: "true" }
              : {}),
        },
      }),
      transformResponse: (response: { data: Issue[]; meta?: unknown }) =>
        transformPaginated<Issue>(response),
      providesTags: ["Issue"],
    }),

    getIssueById: builder.query<Issue, string>({
      query: (id) => `/issues/${id}`,
      transformResponse: (response: { data: Issue }) => response.data,
      providesTags: (_r, _e, id) => [{ type: "Issue", id }],
    }),

    getIssueTimeline: builder.query<
      {
        activity_logs: Issue["activityLogs"];
        escalations: Issue["escalations"];
        resolutions: Issue["resolutions"];
      },
      string
    >({
      query: (id) => `/issues/${id}/timeline`,
      transformResponse: (response: { data: unknown }) =>
        response.data as {
          activity_logs: Issue["activityLogs"];
          escalations: Issue["escalations"];
          resolutions: Issue["resolutions"];
        },
      providesTags: (_r, _e, id) => [{ type: "Issue", id }],
    }),

    createIssue: builder.mutation<Issue, CreateIssuePayload>({
      query: (body) => ({ url: "/issues", method: "POST", body }),
      transformResponse: (response: { data: Issue }) => response.data,
      invalidatesTags: ["Issue", "IssueDashboard"],
    }),

    escalateIssue: builder.mutation<
      Issue,
      {
        id: string;
        escalation_reason: string;
        note?: string;
        attachment_ids?: string[];
      }
    >({
      query: ({ id, ...body }) => ({
        url: `/issues/${id}/escalate`,
        method: "POST",
        body,
      }),
      transformResponse: (response: { data: Issue }) => response.data,
      invalidatesTags: (_r, _e, { id }) => [{ type: "Issue", id }, "Issue", "IssueDashboard"],
    }),

    getIssueAssignmentOptions: builder.query<IssueAssignmentOptions, string>({
      query: (id) => `/issues/${id}/assignment-options`,
      transformResponse: (response: { data: IssueAssignmentOptions }) =>
        response.data,
      providesTags: (_r, _e, id) => [{ type: "Issue", id }],
    }),

    assignIssue: builder.mutation<
      Issue,
      {
        id: string;
        assignment_type?: IssueAssignmentType;
        to_department_id?: string;
        to_user_id?: string;
        note?: string;
      }
    >({
      query: ({ id, ...body }) => ({
        url: `/issues/${id}/assign`,
        method: "POST",
        body,
      }),
      transformResponse: (response: { data: Issue }) => response.data,
      invalidatesTags: (_r, _e, { id }) => [
        { type: "Issue", id },
        "Issue",
        "IssueDashboard",
      ],
    }),

    unassignIssueUser: builder.mutation<
      Issue,
      { id: string; to_user_id: string; note?: string }
    >({
      query: ({ id, ...body }) => ({
        url: `/issues/${id}/unassign-user`,
        method: "POST",
        body,
      }),
      transformResponse: (response: { data: Issue }) => response.data,
      invalidatesTags: (_r, _e, { id }) => [
        { type: "Issue", id },
        "Issue",
        "IssueDashboard",
      ],
    }),

    unassignIssueDepartment: builder.mutation<
      Issue,
      { id: string; note?: string }
    >({
      query: ({ id, ...body }) => ({
        url: `/issues/${id}/unassign-department`,
        method: "POST",
        body,
      }),
      transformResponse: (response: { data: Issue }) => response.data,
      invalidatesTags: (_r, _e, { id }) => [
        { type: "Issue", id },
        "Issue",
        "IssueDashboard",
      ],
    }),

    markIssue: builder.mutation<Issue, string>({
      query: (id) => ({
        url: `/issues/${id}/mark`,
        method: "POST",
      }),
      transformResponse: (response: { data: Issue }) => response.data,
      invalidatesTags: (_r, _e, id) => [{ type: "Issue", id }, "Issue", "IssueDashboard"],
    }),

    releaseIssue: builder.mutation<Issue, { id: string; note?: string }>({
      query: ({ id, ...body }) => ({
        url: `/issues/${id}/release`,
        method: "POST",
        body,
      }),
      transformResponse: (response: { data: Issue }) => response.data,
      invalidatesTags: (_r, _e, { id }) => [{ type: "Issue", id }, "Issue", "IssueDashboard"],
    }),

    resolveIssue: builder.mutation<
      Issue,
      {
        id: string;
        action_taken: string;
        note?: string;
        attachment_ids?: string[];
      }
    >({
      query: ({ id, ...body }) => ({
        url: `/issues/${id}/resolve`,
        method: "POST",
        body,
      }),
      transformResponse: (response: { data: Issue }) => response.data,
      invalidatesTags: (_r, _e, { id }) => [{ type: "Issue", id }, "Issue", "IssueDashboard"],
    }),

    closeIssue: builder.mutation<Issue, { id: string; note?: string }>({
      query: ({ id, ...body }) => ({
        url: `/issues/${id}/close`,
        method: "POST",
        body,
      }),
      transformResponse: (response: { data: Issue }) => response.data,
      invalidatesTags: (_r, _e, { id }) => [{ type: "Issue", id }, "Issue", "IssueDashboard"],
    }),

    reopenIssue: builder.mutation<
      Issue,
      { id: string; note?: string; escalation_reason?: string }
    >({
      query: ({ id, ...body }) => ({
        url: `/issues/${id}/reopen`,
        method: "POST",
        body,
      }),
      transformResponse: (response: { data: Issue }) => response.data,
      invalidatesTags: (_r, _e, { id }) => [{ type: "Issue", id }, "Issue", "IssueDashboard"],
    }),

    getIssueDashboardStats: builder.query<
      IssueDashboardStats,
      {
        structure_id?: string;
        department_id?: string;
        include_children?: boolean;
        structure_scope?: "origin" | "tree" | "assigned";
        raised_by_user_id?: string;
        assigned_to_user_id?: string;
        current_assigned_department_id?: string;
        current_assigned_department_scope?: "exact" | "subtree";
        date_from?: string;
        date_to?: string;
      } | void
    >({
      query: (params) => ({
        url: "/issues/dashboard/stats",
        params: {
          ...(params || {}),
          ...(params?.include_children === false
            ? { include_children: "false" }
            : params?.structure_id && params?.include_children !== false
              ? { include_children: "true" }
              : {}),
        },
      }),
      transformResponse: (response: { data: IssueDashboardStats }) =>
        response.data,
      providesTags: (_result, _error, arg) => [
        { type: "IssueDashboard", id: JSON.stringify(arg ?? {}) },
      ],
    }),

    getSlaBreachedIssues: builder.query<Issue[], { structure_id?: string; limit?: number } | void>({
      query: (params) => ({
        url: "/issues/sla-breached",
        params: params || {},
      }),
      transformResponse: (response: { data: Issue[] }) => response.data ?? [],
      providesTags: ["Issue"],
    }),

    /** Public track by ticket number — no auth required */
    getIssueByTicketNumber: builder.query<PublicTrackedComplaint, string>({
      query: (ticketNumber) =>
        `/issues/track/${encodeURIComponent(ticketNumber.trim())}`,
      transformResponse: (response: { data: PublicTrackedComplaint }) =>
        response.data,
    }),
  }),
});

export const {
  useGetIssuesQuery,
  useGetIssueByIdQuery,
  useGetIssueTimelineQuery,
  useCreateIssueMutation,
  useMarkIssueMutation,
  useReleaseIssueMutation,
  useEscalateIssueMutation,
  useGetIssueAssignmentOptionsQuery,
  useAssignIssueMutation,
  useUnassignIssueUserMutation,
  useUnassignIssueDepartmentMutation,
  useResolveIssueMutation,
  useCloseIssueMutation,
  useReopenIssueMutation,
  useGetIssueDashboardStatsQuery,
  useGetSlaBreachedIssuesQuery,
  useGetIssueByTicketNumberQuery,
} = issueApi;
