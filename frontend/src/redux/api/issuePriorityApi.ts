import { baseApi } from "../baseApi";
import type {
  IssuePriority,
  EscalationMode,
  EscalationPreviewData,
  ReopenAfterUnit,
} from "../types/issue";

export type CreatePriorityPayload = {
  name: string;
  code: string;
  color?: string;
  description?: string;
  escalation_mode?: EscalationMode;
  auto_escalate_enabled?: boolean;
  target_structure_id?: string | null;
  target_department_id?: string | null;
  max_department_levels_to_skip?: number;
  max_structure_levels_to_skip?: number;
  sla_hours?: number | null;
  auto_escalate_after_hours?: number | null;
  require_approval_before_close?: boolean;
  require_top_department_review?: boolean;
  require_structure_admin_approval?: boolean;
  reopen_after_value?: number | null;
  reopen_after_unit?: ReopenAfterUnit | null;
  is_active?: boolean;
  sort_order?: number;
};

export const issuePriorityApi = baseApi.injectEndpoints({
  overrideExisting: true,
  endpoints: (builder) => ({
    getPriorities: builder.query<IssuePriority[], { is_active?: boolean } | void>({
      query: (params) => ({
        url: "/issue-priorities",
        params: params || {},
      }),
      transformResponse: (response: { data: IssuePriority[] }) =>
        response.data ?? [],
      providesTags: ["IssuePriority"],
    }),

    getPriorityById: builder.query<IssuePriority, string>({
      query: (id) => `/issue-priorities/${id}`,
      transformResponse: (response: { data: IssuePriority }) => response.data,
      providesTags: (_r, _e, id) => [{ type: "IssuePriority", id }],
    }),

    createPriority: builder.mutation<IssuePriority, CreatePriorityPayload>({
      query: (body) => ({ url: "/issue-priorities", method: "POST", body }),
      transformResponse: (response: { data: IssuePriority }) => response.data,
      invalidatesTags: ["IssuePriority"],
    }),

    updatePriority: builder.mutation<
      IssuePriority,
      { id: string; data: Partial<CreatePriorityPayload> }
    >({
      query: ({ id, data }) => ({
        url: `/issue-priorities/${id}`,
        method: "PUT",
        body: data,
      }),
      transformResponse: (response: { data: IssuePriority }) => response.data,
      invalidatesTags: ["IssuePriority"],
    }),

    deletePriority: builder.mutation<{ message: string }, string>({
      query: (id) => ({ url: `/issue-priorities/${id}`, method: "DELETE" }),
      invalidatesTags: ["IssuePriority"],
    }),

    reorderPriorities: builder.mutation<
      IssuePriority[],
      { items: { priority_id: string; sort_order: number }[] }
    >({
      query: (body) => ({
        url: "/issue-priorities/reorder",
        method: "POST",
        body,
      }),
      transformResponse: (response: { data: IssuePriority[] }) =>
        response.data ?? [],
      invalidatesTags: ["IssuePriority"],
    }),

    previewEscalationFlow: builder.mutation<
      EscalationPreviewData,
      {
        structure_id: string;
        department_id: string;
        priority_id?: string;
        priority_config?: Record<string, unknown>;
      }
    >({
      query: (body) => ({
        url: "/issue-priorities/preview",
        method: "POST",
        body,
      }),
      transformResponse: (response: { data: EscalationPreviewData }) =>
        response.data,
    }),
  }),
});

export const {
  useGetPrioritiesQuery,
  useGetPriorityByIdQuery,
  useCreatePriorityMutation,
  useUpdatePriorityMutation,
  useDeletePriorityMutation,
  useReorderPrioritiesMutation,
  usePreviewEscalationFlowMutation,
} = issuePriorityApi;
