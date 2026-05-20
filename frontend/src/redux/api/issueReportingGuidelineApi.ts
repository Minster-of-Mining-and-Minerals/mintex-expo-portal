import { baseApi } from "../baseApi";
import type {
  CreateReportingGuidelinePayload,
  GuidelineSection,
  IssueReportingGuideline,
  UpdateReportingGuidelinePayload,
} from "../types/issueReportingGuideline";

export const issueReportingGuidelineApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getActiveReportingGuidelines: builder.query<GuidelineSection[], void>({
      query: () => "/issue-reporting-guidelines/active",
      transformResponse: (response: { data: GuidelineSection[] }) =>
        response.data ?? [],
      providesTags: ["IssueReportingGuideline"],
    }),

    getReportingGuidelines: builder.query<
      IssueReportingGuideline[],
      { is_active?: boolean } | void
    >({
      query: (params) => ({
        url: "/issue-reporting-guidelines",
        params: params ?? {},
      }),
      transformResponse: (response: { data: IssueReportingGuideline[] }) =>
        response.data ?? [],
      providesTags: ["IssueReportingGuideline"],
    }),

    getReportingGuidelineById: builder.query<IssueReportingGuideline, string>({
      query: (id) => `/issue-reporting-guidelines/${id}`,
      transformResponse: (response: { data: IssueReportingGuideline }) =>
        response.data,
      providesTags: (_r, _e, id) => [{ type: "IssueReportingGuideline", id }],
    }),

    createReportingGuideline: builder.mutation<
      IssueReportingGuideline,
      CreateReportingGuidelinePayload
    >({
      query: (body) => ({
        url: "/issue-reporting-guidelines",
        method: "POST",
        body: {
          ...body,
          title: body.title,
        },
      }),
      transformResponse: (response: { data: IssueReportingGuideline }) =>
        response.data,
      invalidatesTags: ["IssueReportingGuideline"],
    }),

    updateReportingGuideline: builder.mutation<
      IssueReportingGuideline,
      { id: string; body: UpdateReportingGuidelinePayload }
    >({
      query: ({ id, body }) => ({
        url: `/issue-reporting-guidelines/${id}`,
        method: "PUT",
        body,
      }),
      transformResponse: (response: { data: IssueReportingGuideline }) =>
        response.data,
      invalidatesTags: ["IssueReportingGuideline"],
    }),

    deleteReportingGuideline: builder.mutation<void, string>({
      query: (id) => ({
        url: `/issue-reporting-guidelines/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["IssueReportingGuideline"],
    }),

    reorderReportingGuidelines: builder.mutation<
      IssueReportingGuideline[],
      { items: { guideline_id: string; sort_order: number }[] }
    >({
      query: (body) => ({
        url: "/issue-reporting-guidelines/reorder",
        method: "POST",
        body,
      }),
      transformResponse: (response: { data: IssueReportingGuideline[] }) =>
        response.data ?? [],
      invalidatesTags: ["IssueReportingGuideline"],
    }),
  }),
});

export const {
  useGetActiveReportingGuidelinesQuery,
  useGetReportingGuidelinesQuery,
  useGetReportingGuidelineByIdQuery,
  useCreateReportingGuidelineMutation,
  useUpdateReportingGuidelineMutation,
  useDeleteReportingGuidelineMutation,
  useReorderReportingGuidelinesMutation,
} = issueReportingGuidelineApi;
