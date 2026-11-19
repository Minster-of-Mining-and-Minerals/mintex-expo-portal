import { baseApi } from "../baseApi";
import type {
  RegistrationForm,
  RegistrationFormVersion,
  RegistrationCard,
  RegistrationSubmission,
  FormSchemaDefinition,
  FormFieldValue,
  UploadedFileMeta,
} from "../types/registration";

export interface PaginationParams {
  page?: number;
  limit?: number;
  search?: string;
  sortBy?: string;
  sortOrder?: "ASC" | "DESC";
}

export interface PaginatedResult<T> {
  data: T[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

interface ApiResponse<T> {
  status: boolean;
  message?: string;
  data: T;
}

export const registrationApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // ==========================================
    // Registration Forms Endpoints
    // ==========================================
    getRegistrationForms: builder.query<
      PaginatedResult<RegistrationForm>,
      PaginationParams & { status?: string; category?: string } | void
    >({
      query: (params) => ({
        url: "/admin/registration-forms",
        params: params || {},
      }),
      providesTags: ["RegistrationForms"],
    }),

    getRegistrationFormById: builder.query<RegistrationForm, string>({
      query: (id) => `/admin/registration-forms/${id}`,
      transformResponse: (response: ApiResponse<RegistrationForm>) => response.data,
      providesTags: (_r, _e, id) => [{ type: "RegistrationForms", id }],
    }),

    createRegistrationForm: builder.mutation<
      RegistrationForm,
      {
        title: string;
        slug?: string;
        description?: string;
        category?: string;
        status?: string;
        schema_definition?: FormSchemaDefinition;
      }
    >({
      query: (body) => ({
        url: "/admin/registration-forms",
        method: "POST",
        body,
      }),
      transformResponse: (response: ApiResponse<RegistrationForm>) => response.data,
      invalidatesTags: ["RegistrationForms"],
    }),

    updateRegistrationForm: builder.mutation<
      RegistrationForm,
      {
        id: string;
        data: {
          title?: string;
          slug?: string;
          description?: string;
          category?: string;
          status?: string;
        };
      }
    >({
      query: ({ id, data }) => ({
        url: `/admin/registration-forms/${id}`,
        method: "PUT",
        body: data,
      }),
      transformResponse: (response: ApiResponse<RegistrationForm>) => response.data,
      invalidatesTags: (_r, _e, { id }) => [
        { type: "RegistrationForms", id },
        "RegistrationForms",
        "RegistrationCards",
      ],
    }),

    updateRegistrationFormSchema: builder.mutation<
      RegistrationFormVersion,
      {
        id: string;
        schema_definition: FormSchemaDefinition;
        changelog?: string;
        force_new_version?: boolean;
        update_assigned_cards?: boolean;
      }
    >({
      query: ({ id, ...body }) => ({
        url: `/admin/registration-forms/${id}/schema`,
        method: "PUT",
        body,
      }),
      transformResponse: (response: ApiResponse<RegistrationFormVersion>) => response.data,
      invalidatesTags: (_r, _e, { id }) => [
        { type: "RegistrationForms", id },
        "RegistrationForms",
        "RegistrationCards",
      ],
    }),

    duplicateRegistrationForm: builder.mutation<RegistrationForm, string>({
      query: (id) => ({
        url: `/admin/registration-forms/${id}/duplicate`,
        method: "POST",
      }),
      transformResponse: (response: ApiResponse<RegistrationForm>) => response.data,
      invalidatesTags: ["RegistrationForms"],
    }),

    updateRegistrationFormStatus: builder.mutation<
      RegistrationForm,
      { id: string; status: "DRAFT" | "ACTIVE" | "ARCHIVED" }
    >({
      query: ({ id, status }) => ({
        url: `/admin/registration-forms/${id}/status`,
        method: "PATCH",
        body: { status },
      }),
      transformResponse: (response: ApiResponse<RegistrationForm>) => response.data,
      invalidatesTags: (_r, _e, { id }) => [
        { type: "RegistrationForms", id },
        "RegistrationForms",
        "RegistrationCards",
      ],
    }),

    archiveRegistrationForm: builder.mutation<{ message: string }, string>({
      query: (id) => ({
        url: `/admin/registration-forms/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["RegistrationForms"],
    }),

    // ==========================================
    // Registration Cards Endpoints
    // ==========================================
    getRegistrationCards: builder.query<
      PaginatedResult<RegistrationCard>,
      PaginationParams & { status?: string } | void
    >({
      query: (params) => ({
        url: "/admin/registration-cards",
        params: params || {},
      }),
      providesTags: ["RegistrationCards"],
    }),

    getRegistrationCardById: builder.query<RegistrationCard, string>({
      query: (id) => `/admin/registration-cards/${id}`,
      transformResponse: (response: ApiResponse<RegistrationCard>) => response.data,
      providesTags: (_r, _e, id) => [{ type: "RegistrationCards", id }],
    }),

    createRegistrationCard: builder.mutation<
      RegistrationCard,
      Partial<RegistrationCard>
    >({
      query: (body) => ({
        url: "/admin/registration-cards",
        method: "POST",
        body,
      }),
      transformResponse: (response: ApiResponse<RegistrationCard>) => response.data,
      invalidatesTags: ["RegistrationCards"],
    }),

    updateRegistrationCard: builder.mutation<
      RegistrationCard,
      { id: string; data: Partial<RegistrationCard> }
    >({
      query: ({ id, data }) => ({
        url: `/admin/registration-cards/${id}`,
        method: "PUT",
        body: data,
      }),
      transformResponse: (response: ApiResponse<RegistrationCard>) => response.data,
      invalidatesTags: (_r, _e, { id }) => [
        { type: "RegistrationCards", id },
        "RegistrationCards",
      ],
    }),

    updateRegistrationCardStatus: builder.mutation<
      RegistrationCard,
      { id: string; status: "DRAFT" | "PUBLISHED" | "UNPUBLISHED" | "ARCHIVED" }
    >({
      query: ({ id, status }) => ({
        url: `/admin/registration-cards/${id}/status`,
        method: "PATCH",
        body: { status },
      }),
      transformResponse: (response: ApiResponse<RegistrationCard>) => response.data,
      invalidatesTags: (_r, _e, { id }) => [
        { type: "RegistrationCards", id },
        "RegistrationCards",
      ],
    }),

    reorderRegistrationCards: builder.mutation<
      void,
      Array<{ id: string; display_order: number }>
    >({
      query: (items) => ({
        url: "/admin/registration-cards/reorder",
        method: "PATCH",
        body: { items },
      }),
      invalidatesTags: ["RegistrationCards"],
    }),

    deleteRegistrationCard: builder.mutation<{ message: string }, string>({
      query: (id) => ({
        url: `/admin/registration-cards/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["RegistrationCards"],
    }),

    // ==========================================
    // Registration Submissions Endpoints (Admin)
    // ==========================================
    getRegistrationSubmissions: builder.query<
      PaginatedResult<RegistrationSubmission>,
      PaginationParams & {
        card_id?: string;
        form_id?: string;
        status?: string;
        start_date?: string;
        end_date?: string;
      } | void
    >({
      query: (params) => ({
        url: "/admin/registrations",
        params: params || {},
      }),
      providesTags: ["RegistrationSubmissions"],
    }),

    getRegistrationSubmissionById: builder.query<
      RegistrationSubmission,
      string
    >({
      query: (id) => `/admin/registrations/${id}`,
      transformResponse: (response: ApiResponse<RegistrationSubmission>) => response.data,
      providesTags: (_r, _e, id) => [{ type: "RegistrationSubmissions", id }],
    }),

    updateRegistrationSubmissionStatus: builder.mutation<
      RegistrationSubmission,
      {
        id: string;
        status:
          | "SUBMITTED"
          | "UNDER_REVIEW"
          | "APPROVED"
          | "REJECTED"
          | "CANCELLED";
        notes?: string;
      }
    >({
      query: ({ id, ...body }) => ({
        url: `/admin/registrations/${id}/status`,
        method: "PATCH",
        body,
      }),
      transformResponse: (response: ApiResponse<RegistrationSubmission>) => response.data,
      invalidatesTags: (_r, _e, { id }) => [
        { type: "RegistrationSubmissions", id },
        "RegistrationSubmissions",
      ],
    }),

    // ==========================================
    // Public Registration Endpoints
    // ==========================================
    getPublicRegistrationCards: builder.query<RegistrationCard[], void>({
      query: () => "/public/registration/cards",
      transformResponse: (response: ApiResponse<RegistrationCard[]>) => response.data,
      providesTags: ["RegistrationCards"],
    }),

    getPublicRegistrationCardBySlug: builder.query<
      {
        id: string;
        title: string;
        slug: string;
        short_description?: string;
        detailed_description?: string;
        icon: string;
        image_url?: string;
        badge_text?: string;
        availability: { status: string; label: string; is_open: boolean };
        form: {
          id: string;
          title: string;
          category: string;
          version_id: string;
          version_number: number;
          schema: FormSchemaDefinition;
        };
      },
      string
    >({
      query: (slug) => `/public/registration/cards/${slug}`,
      transformResponse: (
        response: ApiResponse<{
          id: string;
          title: string;
          slug: string;
          short_description?: string;
          detailed_description?: string;
          icon: string;
          image_url?: string;
          badge_text?: string;
          availability: { status: string; label: string; is_open: boolean };
          form: {
            id: string;
            title: string;
            category: string;
            version_id: string;
            version_number: number;
            schema: FormSchemaDefinition;
          };
        }>
      ) => response.data,
    }),

    uploadPublicRegistrationFile: builder.mutation<
      UploadedFileMeta,
      FormData
    >({
      query: (formData) => ({
        url: "/public/registration/upload",
        method: "POST",
        body: formData,
      }),
      transformResponse: (response: ApiResponse<UploadedFileMeta>) => response.data,
    }),

    submitPublicRegistration: builder.mutation<
      {
        id: string;
        reference_number: string;
        status: string;
        submitted_at: string;
        applicant_name: string;
        applicant_email: string;
        card_title: string;
        sponsorship_level?: {
          id: string;
          name: string;
          amount: number;
          currency: string;
          payment_terms?: string;
        } | null;
        required_amount?: number | null;
        currency?: string | null;
        payment_status?: string;
      },
      {
        card_id: string;
        sponsorship_level_id?: string;
        values: Record<string, FormFieldValue>;
        files?: UploadedFileMeta[];
      }
    >({
      query: (body) => ({
        url: "/public/registration/submit",
        method: "POST",
        body,
      }),
      transformResponse: (
        response: ApiResponse<{
          id: string;
          reference_number: string;
          status: string;
          submitted_at: string;
          applicant_name: string;
          applicant_email: string;
          card_title: string;
        }>
      ) => response.data,
      invalidatesTags: ["RegistrationSubmissions", "RegistrationCards"],
    }),
  }),
});

export const {
  // Forms
  useGetRegistrationFormsQuery,
  useGetRegistrationFormByIdQuery,
  useCreateRegistrationFormMutation,
  useUpdateRegistrationFormMutation,
  useUpdateRegistrationFormSchemaMutation,
  useDuplicateRegistrationFormMutation,
  useUpdateRegistrationFormStatusMutation,
  useArchiveRegistrationFormMutation,
  // Cards
  useGetRegistrationCardsQuery,
  useGetRegistrationCardByIdQuery,
  useCreateRegistrationCardMutation,
  useUpdateRegistrationCardMutation,
  useUpdateRegistrationCardStatusMutation,
  useReorderRegistrationCardsMutation,
  useDeleteRegistrationCardMutation,
  // Submissions
  useGetRegistrationSubmissionsQuery,
  useGetRegistrationSubmissionByIdQuery,
  useUpdateRegistrationSubmissionStatusMutation,
  // Public
  useGetPublicRegistrationCardsQuery,
  useGetPublicRegistrationCardBySlugQuery,
  useUploadPublicRegistrationFileMutation,
  useSubmitPublicRegistrationMutation,
} = registrationApi;
