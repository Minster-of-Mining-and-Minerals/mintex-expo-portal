import { baseApi } from "../baseApi";
import type { PaginatedResponse, PaginationParams } from "../types/pagination";
import { transformPaginated } from "../utils/paginatedResponse";
import type {
  CreateIssuePayload,
  GroupComplaintHandler,
  Issue,
  IssueStatus,
} from "../types/issue";

export const groupComplaintApi = baseApi.injectEndpoints({
  overrideExisting: true,
  endpoints: (builder) => ({
    getGroupComplaintHandlers: builder.query<
      PaginatedResponse<GroupComplaintHandler>,
      { search?: string } & PaginationParams
    >({
      query: (params) => ({
        url: "/group-complaints/handlers",
        params,
      }),
      transformResponse: (response: {
        data: GroupComplaintHandler[];
        meta?: unknown;
      }) => transformPaginated<GroupComplaintHandler>(response),
      providesTags: ["GroupComplaint"],
    }),

    getGroupComplaints: builder.query<
      PaginatedResponse<Issue>,
      {
        status?: IssueStatus;
        priority_id?: string;
        search?: string;
        raised_by_user_id?: string;
      } & PaginationParams
    >({
      query: (params) => ({
        url: "/group-complaints",
        params,
      }),
      transformResponse: (response: { data: Issue[]; meta?: unknown }) =>
        transformPaginated<Issue>(response),
      providesTags: ["GroupComplaint"],
    }),

    createGroupComplaint: builder.mutation<Issue, CreateIssuePayload>({
      query: (body) => ({
        url: "/group-complaints",
        method: "POST",
        body,
      }),
      transformResponse: (response: { data: Issue }) => response.data,
      invalidatesTags: ["GroupComplaint", "Issue"],
    }),

    getGroupComplaintById: builder.query<Issue, string>({
      query: (id) => `/group-complaints/${id}`,
      transformResponse: (response: { data: Issue }) => response.data,
      providesTags: (_r, _e, id) => [{ type: "GroupComplaint", id }],
    }),

    updateGroupComplaintStatus: builder.mutation<
      Issue,
      { id: string; status: "OPEN" | "IN_PROGRESS"; note?: string }
    >({
      query: ({ id, ...body }) => ({
        url: `/group-complaints/${id}/status`,
        method: "PATCH",
        body,
      }),
      transformResponse: (response: { data: Issue }) => response.data,
      invalidatesTags: (_r, _e, { id }) => [
        { type: "GroupComplaint", id },
        "GroupComplaint",
      ],
    }),

    resolveGroupComplaint: builder.mutation<
      Issue,
      {
        id: string;
        action_taken: string;
        note?: string;
        attachment_ids?: string[];
      }
    >({
      query: ({ id, ...body }) => ({
        url: `/group-complaints/${id}/resolve`,
        method: "POST",
        body,
      }),
      transformResponse: (response: { data: Issue }) => response.data,
      invalidatesTags: (_r, _e, { id }) => [
        { type: "GroupComplaint", id },
        "GroupComplaint",
      ],
    }),
  }),
});

export const {
  useGetGroupComplaintHandlersQuery,
  useGetGroupComplaintsQuery,
  useCreateGroupComplaintMutation,
  useGetGroupComplaintByIdQuery,
  useUpdateGroupComplaintStatusMutation,
  useResolveGroupComplaintMutation,
} = groupComplaintApi;
