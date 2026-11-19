import { baseApi } from "../baseApi";
import type {
  SponsorshipLevel,
  SponsorshipApplication,
  SponsorshipPayment,
  CreateSponsorshipLevelPayload,
  UpdateSponsorshipLevelPayload,
  RecordPaymentPayload,
  PaymentStatus,
} from "../types/sponsorship";
import type { PaginationParams, PaginatedResult } from "./registrationApi";

interface ApiResponse<T> {
  success?: boolean;
  status?: boolean;
  message?: string;
  data: T;
}

export const sponsorshipApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // ==========================================
    // Public Sponsorship Endpoints
    // ==========================================
    getPublicSponsorshipLevels: builder.query<SponsorshipLevel[], void>({
      query: () => "/public/sponsorship/levels",
      transformResponse: (response: ApiResponse<SponsorshipLevel[]>) => response.data || [],
      providesTags: ["SponsorshipLevels"],
    }),

    getPublicSponsorshipLevelBySlug: builder.query<SponsorshipLevel, string>({
      query: (identifier) => `/public/sponsorship/levels/${identifier}`,
      transformResponse: (response: ApiResponse<SponsorshipLevel>) => response.data,
      providesTags: (_r, _e, id) => [{ type: "SponsorshipLevels", id }],
    }),

    // ==========================================
    // Admin Sponsorship Levels Endpoints
    // ==========================================
    getSponsorshipLevels: builder.query<
      PaginatedResult<SponsorshipLevel>,
      PaginationParams & { status?: string } | void
    >({
      query: (params) => ({
        url: "/admin/sponsorship-levels",
        params: params || {},
      }),
      providesTags: ["SponsorshipLevels"],
    }),

    getSponsorshipLevelById: builder.query<SponsorshipLevel, string>({
      query: (id) => `/admin/sponsorship-levels/${id}`,
      transformResponse: (response: ApiResponse<SponsorshipLevel>) => response.data,
      providesTags: (_r, _e, id) => [{ type: "SponsorshipLevels", id }],
    }),

    createSponsorshipLevel: builder.mutation<SponsorshipLevel, CreateSponsorshipLevelPayload>({
      query: (payload) => ({
        url: "/admin/sponsorship-levels",
        method: "POST",
        body: payload,
      }),
      invalidatesTags: ["SponsorshipLevels"],
    }),

    updateSponsorshipLevel: builder.mutation<SponsorshipLevel, UpdateSponsorshipLevelPayload>({
      query: ({ id, ...body }) => ({
        url: `/admin/sponsorship-levels/${id}`,
        method: "PUT",
        body,
      }),
      invalidatesTags: ["SponsorshipLevels"],
    }),

    updateSponsorshipLevelStatus: builder.mutation<
      SponsorshipLevel,
      { id: string; status: "DRAFT" | "PUBLISHED" | "UNPUBLISHED" | "ARCHIVED" }
    >({
      query: ({ id, status }) => ({
        url: `/admin/sponsorship-levels/${id}/status`,
        method: "PATCH",
        body: { status },
      }),
      invalidatesTags: ["SponsorshipLevels"],
    }),

    duplicateSponsorshipLevel: builder.mutation<SponsorshipLevel, string>({
      query: (id) => ({
        url: `/admin/sponsorship-levels/${id}/duplicate`,
        method: "POST",
      }),
      invalidatesTags: ["SponsorshipLevels"],
    }),

    deleteSponsorshipLevel: builder.mutation<{ message: string }, string>({
      query: (id) => ({
        url: `/admin/sponsorship-levels/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["SponsorshipLevels"],
    }),

    reorderSponsorshipLevels: builder.mutation<
      { message: string },
      Array<{ id: string; display_order: number }>
    >({
      query: (items) => ({
        url: "/admin/sponsorship-levels/reorder",
        method: "PUT",
        body: { items },
      }),
      invalidatesTags: ["SponsorshipLevels"],
    }),

    // ==========================================
    // Admin Sponsorship Applications Endpoints
    // ==========================================
    getSponsorshipApplications: builder.query<
      PaginatedResult<SponsorshipApplication>,
      PaginationParams & {
        level_id?: string;
        payment_status?: string;
        status?: string;
        start_date?: string;
        end_date?: string;
      } | void
    >({
      query: (params) => ({
        url: "/admin/sponsorship-applications",
        params: params || {},
      }),
      providesTags: ["SponsorshipApplications"],
    }),

    getSponsorshipApplicationById: builder.query<SponsorshipApplication, string>({
      query: (id) => `/admin/sponsorship-applications/${id}`,
      transformResponse: (response: ApiResponse<SponsorshipApplication>) => response.data,
      providesTags: (_r, _e, id) => [{ type: "SponsorshipApplications", id }],
    }),

    updateApplicationPaymentStatus: builder.mutation<
      SponsorshipApplication,
      {
        id: string;
        payment_status?: PaymentStatus;
        payment_reference?: string;
        application_status?: string;
        notes?: string;
      }
    >({
      query: ({ id, ...body }) => ({
        url: `/admin/sponsorship-applications/${id}/payment-status`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: ["SponsorshipApplications", "RegistrationSubmissions"],
    }),

    recordSponsorshipPayment: builder.mutation<
      SponsorshipPayment,
      { id: string; payload: RecordPaymentPayload }
    >({
      query: ({ id, payload }) => ({
        url: `/admin/sponsorship-applications/${id}/payments`,
        method: "POST",
        body: payload,
      }),
      invalidatesTags: ["SponsorshipApplications"],
    }),
  }),
});

export const {
  useGetPublicSponsorshipLevelsQuery,
  useGetPublicSponsorshipLevelBySlugQuery,
  useGetSponsorshipLevelsQuery,
  useGetSponsorshipLevelByIdQuery,
  useCreateSponsorshipLevelMutation,
  useUpdateSponsorshipLevelMutation,
  useUpdateSponsorshipLevelStatusMutation,
  useDuplicateSponsorshipLevelMutation,
  useDeleteSponsorshipLevelMutation,
  useReorderSponsorshipLevelsMutation,
  useGetSponsorshipApplicationsQuery,
  useGetSponsorshipApplicationByIdQuery,
  useUpdateApplicationPaymentStatusMutation,
  useRecordSponsorshipPaymentMutation,
} = sponsorshipApi;

