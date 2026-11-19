import { baseApi } from "../baseApi";
import type {
  EventEditionItem,
  EventDayItem,
  EventProgramItem,
  ProgramCategoryItem,
  EventVenueItem,
  SpeakerItem,
  ExhibitionAreaItem,
  ExhibitionSlotItem,
  CompanyExhibitionProfileItem,
  CompanyPromotedProductItem,
  CompanyActivityItem,
  PublicEventOverview,
} from "../types/eventManagement";

export const eventManagementApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // ==========================================
    // PUBLIC ENDPOINTS
    // ==========================================
    getPublicEventOverview: builder.query<{ success: boolean; data: PublicEventOverview }, { slug?: string } | void>({
      query: (params) => ({
        url: "/api/public/event-portal/overview",
        params: params || {},
      }),
      providesTags: ["EventEditions"],
    }),

    getPublicEventDays: builder.query<{ success: boolean; data: EventDayItem[] }, { event_id?: string } | void>({
      query: (params) => ({
        url: "/api/public/event-portal/days",
        params: params || {},
      }),
      providesTags: ["EventEditions"],
    }),

    getPublicDailySchedule: builder.query<
      { success: boolean; data: { programs: EventProgramItem[]; categories: ProgramCategoryItem[] } },
      { event_id?: string; event_day_id?: string; category_slug?: string; search?: string }
    >({
      query: (params) => ({
        url: "/api/public/event-portal/schedules",
        params,
      }),
      providesTags: ["EventPrograms"],
    }),

    getPublicSpeakers: builder.query<
      { success: boolean; data: SpeakerItem[] },
      { category?: string; search?: string; featured_only?: boolean } | void
    >({
      query: (params) => ({
        url: "/api/public/event-portal/speakers",
        params: params || {},
      }),
      providesTags: ["Speakers"],
    }),

    getPublicSpeakerBySlug: builder.query<{ success: boolean; data: SpeakerItem }, string>({
      query: (slug) => `/api/public/event-portal/speakers/${slug}`,
      providesTags: ["Speakers"],
    }),

    getPublicExhibitors: builder.query<
      { success: boolean; data: CompanyExhibitionProfileItem[] },
      { event_id?: string; category?: string; search?: string } | void
    >({
      query: (params) => ({
        url: "/api/public/event-portal/exhibitors",
        params: params || {},
      }),
      providesTags: ["CompanyShowcases", "ExhibitionSlots"],
    }),

    getPublicExhibitorBySlug: builder.query<{ success: boolean; data: CompanyExhibitionProfileItem }, string>({
      query: (slug) => `/api/public/event-portal/exhibitors/${slug}`,
      providesTags: ["CompanyShowcases"],
    }),

    // ==========================================
    // ADMIN: EVENT EDITIONS
    // ==========================================
    getAdminEvents: builder.query<
      { success: boolean; data: EventEditionItem[]; meta: any },
      { status?: string; search?: string; page?: number; limit?: number } | void
    >({
      query: (params) => ({
        url: "/api/admin/event-editions",
        params: params || {},
      }),
      providesTags: ["EventEditions"],
    }),

    getAdminEventById: builder.query<{ success: boolean; data: EventEditionItem }, string>({
      query: (id) => `/api/admin/event-editions/${id}`,
      providesTags: ["EventEditions"],
    }),

    createAdminEvent: builder.mutation<{ success: boolean; data: EventEditionItem }, Partial<EventEditionItem>>({
      query: (body) => ({
        url: "/api/admin/event-editions",
        method: "POST",
        body,
      }),
      invalidatesTags: ["EventEditions"],
    }),

    updateAdminEvent: builder.mutation<
      { success: boolean; data: EventEditionItem },
      { id: string; data: Partial<EventEditionItem> & { regenerate_days?: boolean } }
    >({
      query: ({ id, data }) => ({
        url: `/api/admin/event-editions/${id}`,
        method: "PUT",
        body: data,
      }),
      invalidatesTags: ["EventEditions"],
    }),

    toggleAdminEventStatus: builder.mutation<
      { success: boolean; message: string; data: EventEditionItem },
      { id: string; status: string }
    >({
      query: ({ id, status }) => ({
        url: `/api/admin/event-editions/${id}/status`,
        method: "PATCH",
        body: { status },
      }),
      invalidatesTags: ["EventEditions"],
    }),

    updateAdminEventDay: builder.mutation<
      { success: boolean; data: EventDayItem },
      { id: string; data: Partial<EventDayItem> }
    >({
      query: ({ id, data }) => ({
        url: `/api/admin/event-editions/days/${id}`,
        method: "PUT",
        body: data,
      }),
      invalidatesTags: ["EventEditions"],
    }),

    // ==========================================
    // ADMIN: DAILY PROGRAMS & CONFLICT CHECKING
    // ==========================================
    getAdminPrograms: builder.query<
      { success: boolean; data: EventProgramItem[]; meta: any },
      { event_id?: string; event_day_id?: string; category_id?: string; venue_id?: string; search?: string; page?: number; limit?: number }
    >({
      query: (params) => ({
        url: "/api/admin/event-programs",
        params,
      }),
      providesTags: ["EventPrograms"],
    }),

    checkProgramConflicts: builder.mutation<
      { success: boolean; conflicts: any[] },
      {
        programId?: string;
        eventId: string;
        eventDayId: string;
        venueId?: string;
        startTime: string;
        endTime: string;
        speakerIds?: string[];
      }
    >({
      query: (body) => ({
        url: "/api/admin/event-programs/check-conflicts",
        method: "POST",
        body,
      }),
    }),

    createAdminProgram: builder.mutation<
      { success: boolean; data: EventProgramItem; message: string; conflicts?: any[] },
      any
    >({
      query: (body) => ({
        url: "/api/admin/event-programs",
        method: "POST",
        body,
      }),
      invalidatesTags: ["EventPrograms", "EventEditions"],
    }),

    updateAdminProgram: builder.mutation<
      { success: boolean; data: EventProgramItem; message: string; conflicts?: any[] },
      { id: string; data: any }
    >({
      query: ({ id, data }) => ({
        url: `/api/admin/event-programs/${id}`,
        method: "PUT",
        body: data,
      }),
      invalidatesTags: ["EventPrograms", "EventEditions"],
    }),

    deleteAdminProgram: builder.mutation<{ success: boolean; message: string }, string>({
      query: (id) => ({
        url: `/api/admin/event-programs/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["EventPrograms", "EventEditions"],
    }),

    getProgramCategories: builder.query<{ success: boolean; data: ProgramCategoryItem[] }, void>({
      query: () => "/api/admin/event-programs/categories",
      providesTags: ["ProgramCategories"],
    }),

    createProgramCategory: builder.mutation<{ success: boolean; data: ProgramCategoryItem }, Partial<ProgramCategoryItem>>({
      query: (body) => ({
        url: "/api/admin/event-programs/categories",
        method: "POST",
        body,
      }),
      invalidatesTags: ["ProgramCategories"],
    }),

    getEventVenues: builder.query<{ success: boolean; data: EventVenueItem[] }, { event_id?: string }>({
      query: (params) => ({
        url: "/api/admin/event-programs/venues",
        params,
      }),
      providesTags: ["EventPrograms"],
    }),

    createEventVenue: builder.mutation<{ success: boolean; data: EventVenueItem }, Partial<EventVenueItem>>({
      query: (body) => ({
        url: "/api/admin/event-programs/venues",
        method: "POST",
        body,
      }),
      invalidatesTags: ["EventPrograms"],
    }),

    // ==========================================
    // ADMIN: SPEAKERS
    // ==========================================
    getAdminSpeakers: builder.query<
      { success: boolean; data: SpeakerItem[]; meta: any },
      { category?: string; status?: string; search?: string; page?: number; limit?: number } | void
    >({
      query: (params) => ({
        url: "/api/admin/speakers",
        params: params || {},
      }),
      providesTags: ["Speakers"],
    }),

    getAdminSpeakerById: builder.query<{ success: boolean; data: SpeakerItem }, string>({
      query: (id) => `/api/admin/speakers/${id}`,
      providesTags: ["Speakers"],
    }),

    createAdminSpeaker: builder.mutation<{ success: boolean; data: SpeakerItem }, Partial<SpeakerItem>>({
      query: (body) => ({
        url: "/api/admin/speakers",
        method: "POST",
        body,
      }),
      invalidatesTags: ["Speakers"],
    }),

    updateAdminSpeaker: builder.mutation<{ success: boolean; data: SpeakerItem }, { id: string; data: Partial<SpeakerItem> }>({
      query: ({ id, data }) => ({
        url: `/api/admin/speakers/${id}`,
        method: "PUT",
        body: data,
      }),
      invalidatesTags: ["Speakers"],
    }),

    deleteAdminSpeaker: builder.mutation<{ success: boolean; message: string }, string>({
      query: (id) => ({
        url: `/api/admin/speakers/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Speakers"],
    }),

    // ==========================================
    // ADMIN: EXHIBITION SPACES & ALLOCATIONS
    // ==========================================
    getExhibitionAreas: builder.query<{ success: boolean; data: ExhibitionAreaItem[] }, { event_id?: string }>({
      query: (params) => ({
        url: "/api/admin/exhibition/areas",
        params,
      }),
      providesTags: ["ExhibitionAreas"],
    }),

    createExhibitionArea: builder.mutation<{ success: boolean; data: ExhibitionAreaItem }, Partial<ExhibitionAreaItem>>({
      query: (body) => ({
        url: "/api/admin/exhibition/areas",
        method: "POST",
        body,
      }),
      invalidatesTags: ["ExhibitionAreas"],
    }),

    getExhibitionSlots: builder.query<
      { success: boolean; data: ExhibitionSlotItem[]; meta: any },
      { event_id?: string; exhibition_area_id?: string; status?: string; search?: string; page?: number; limit?: number }
    >({
      query: (params) => ({
        url: "/api/admin/exhibition/slots",
        params,
      }),
      providesTags: ["ExhibitionSlots"],
    }),

    createExhibitionSlot: builder.mutation<{ success: boolean; data: ExhibitionSlotItem }, Partial<ExhibitionSlotItem>>({
      query: (body) => ({
        url: "/api/admin/exhibition/slots",
        method: "POST",
        body,
      }),
      invalidatesTags: ["ExhibitionSlots", "ExhibitionAreas"],
    }),

    getEligibleCompanies: builder.query<{ success: boolean; data: any[] }, { event_id?: string }>({
      query: (params) => ({
        url: "/api/admin/exhibition/eligible-companies",
        params,
      }),
      providesTags: ["ExhibitionSlots"],
    }),

    allocateExhibitionSlot: builder.mutation<
      { success: boolean; message: string; data: any },
      { slot_id: string; registration_id: string; notes?: string }
    >({
      query: (body) => ({
        url: "/api/admin/exhibition/allocate",
        method: "POST",
        body,
      }),
      invalidatesTags: ["ExhibitionSlots", "ExhibitionAreas", "CompanyShowcases"],
    }),

    releaseExhibitionSlot: builder.mutation<
      { success: boolean; message: string; data: any },
      { slot_id: string; release_reason?: string }
    >({
      query: (body) => ({
        url: "/api/admin/exhibition/release",
        method: "POST",
        body,
      }),
      invalidatesTags: ["ExhibitionSlots", "ExhibitionAreas", "CompanyShowcases"],
    }),

    // ==========================================
    // ADMIN: COMPANY SHOWCASES
    // ==========================================
    getCompanyProfiles: builder.query<
      { success: boolean; data: CompanyExhibitionProfileItem[]; meta: any },
      { event_id?: string; publication_status?: string; search?: string; page?: number; limit?: number }
    >({
      query: (params) => ({
        url: "/api/admin/company-showcase/profiles",
        params,
      }),
      providesTags: ["CompanyShowcases"],
    }),

    getCompanyProfileById: builder.query<{ success: boolean; data: CompanyExhibitionProfileItem }, string>({
      query: (id) => `/api/admin/company-showcase/profiles/${id}`,
      providesTags: ["CompanyShowcases"],
    }),

    updateCompanyProfile: builder.mutation<
      { success: boolean; data: CompanyExhibitionProfileItem },
      { id: string; data: Partial<CompanyExhibitionProfileItem> }
    >({
      query: ({ id, data }) => ({
        url: `/api/admin/company-showcase/profiles/${id}`,
        method: "PUT",
        body: data,
      }),
      invalidatesTags: ["CompanyShowcases"],
    }),

    addCompanyProduct: builder.mutation<
      { success: boolean; data: CompanyPromotedProductItem },
      Partial<CompanyPromotedProductItem>
    >({
      query: (body) => ({
        url: "/api/admin/company-showcase/products",
        method: "POST",
        body,
      }),
      invalidatesTags: ["CompanyShowcases"],
    }),

    addCompanyActivity: builder.mutation<
      { success: boolean; data: CompanyActivityItem },
      Partial<CompanyActivityItem>
    >({
      query: (body) => ({
        url: "/api/admin/company-showcase/activities",
        method: "POST",
        body,
      }),
      invalidatesTags: ["CompanyShowcases"],
    }),
  }),
});

export const {
  useGetPublicEventOverviewQuery,
  useGetPublicEventDaysQuery,
  useGetPublicDailyScheduleQuery,
  useGetPublicSpeakersQuery,
  useGetPublicSpeakerBySlugQuery,
  useGetPublicExhibitorsQuery,
  useGetPublicExhibitorBySlugQuery,

  useGetAdminEventsQuery,
  useGetAdminEventByIdQuery,
  useCreateAdminEventMutation,
  useUpdateAdminEventMutation,
  useToggleAdminEventStatusMutation,
  useUpdateAdminEventDayMutation,

  useGetAdminProgramsQuery,
  useCheckProgramConflictsMutation,
  useCreateAdminProgramMutation,
  useUpdateAdminProgramMutation,
  useDeleteAdminProgramMutation,
  useGetProgramCategoriesQuery,
  useCreateProgramCategoryMutation,
  useGetEventVenuesQuery,
  useCreateEventVenueMutation,

  useGetAdminSpeakersQuery,
  useGetAdminSpeakerByIdQuery,
  useCreateAdminSpeakerMutation,
  useUpdateAdminSpeakerMutation,
  useDeleteAdminSpeakerMutation,

  useGetExhibitionAreasQuery,
  useCreateExhibitionAreaMutation,
  useGetExhibitionSlotsQuery,
  useCreateExhibitionSlotMutation,
  useGetEligibleCompaniesQuery,
  useAllocateExhibitionSlotMutation,
  useReleaseExhibitionSlotMutation,

  useGetCompanyProfilesQuery,
  useGetCompanyProfileByIdQuery,
  useUpdateCompanyProfileMutation,
  useAddCompanyProductMutation,
  useAddCompanyActivityMutation,
} = eventManagementApi;

