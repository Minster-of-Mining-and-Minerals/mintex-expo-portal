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
  RegistrationEventPassItem,
  EventCheckInItem,
  AttendanceStatsData,
  B2BMeetingItem,
  B2BAnalyticsData,
  EventNotificationItem,
  PublicFloorPlanData,
  UnifiedEventAnalyticsData,
  OperationsOverviewData,
  SponsorBenefitFulfillmentItem,
  SponsorFulfillmentStatsData,
  EventFeedbackItem,
  EventFeedbackStatsData,
  ExecutivePostEventReportData,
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

    // ==========================================
    // ADVANCED EVENT ECOSYSTEM ENDPOINTS
    // ==========================================
    getPublicFloorPlan: builder.query<{ success: boolean; data: PublicFloorPlanData }, { event_id?: string; slug?: string } | void>({
      query: (params) => ({
        url: "/api/public/event-portal/floor-plan",
        params: params || {},
      }),
      providesTags: ["ExhibitionAreas", "CompanyShowcases"],
    }),

    getDigitalPass: builder.query<{ success: boolean; data: RegistrationEventPassItem }, string>({
      query: (tokenOrRef) => ({
        url: `/api/event-attendance/pass/${tokenOrRef}`,
      }),
    }),

    getAttendanceStats: builder.query<{ success: boolean; data: AttendanceStatsData }, { event_id?: string } | void>({
      query: (params) => ({
        url: "/api/event-attendance/stats",
        params: params || {},
      }),
      providesTags: ["EventAttendance"],
    }),

    listEventPasses: builder.query<
      { success: boolean; data: RegistrationEventPassItem[]; meta: any },
      { event_id?: string; category?: string; search?: string; status?: string; page?: number; limit?: number }
    >({
      query: (params) => ({
        url: "/api/event-attendance/passes",
        params,
      }),
      providesTags: ["EventAttendance"],
    }),

    listCheckInLogs: builder.query<
      { success: boolean; data: EventCheckInItem[]; meta: any },
      { event_id?: string; entrance_name?: string; check_in_type?: string; page?: number; limit?: number }
    >({
      query: (params) => ({
        url: "/api/event-attendance/logs",
        params,
      }),
      providesTags: ["EventAttendance"],
    }),

    scanCheckIn: builder.mutation<
      { success: boolean; duplicate_warning?: boolean; message: string; data: any },
      { qr_token?: string; badge_reference?: string; registration_reference?: string; entrance_name: string; scan_method?: string; check_in_type?: string; notes?: string }
    >({
      query: (body) => ({
        url: "/api/event-attendance/scan-check-in",
        method: "POST",
        body,
      }),
      invalidatesTags: ["EventAttendance"],
    }),

    issuePass: builder.mutation<
      { success: boolean; data: RegistrationEventPassItem },
      { registration_id: string; event_id: string }
    >({
      query: (body) => ({
        url: "/api/event-attendance/issue-pass",
        method: "POST",
        body,
      }),
      invalidatesTags: ["EventAttendance"],
    }),

    // B2B Matchmaking
    getB2BCompanies: builder.query<{ success: boolean; data: any[] }, { event_id?: string; search?: string; category?: string } | void>({
      query: (params) => ({
        url: "/api/b2b-meetings/companies",
        params: params || {},
      }),
    }),

    listB2BMeetings: builder.query<
      { success: boolean; data: B2BMeetingItem[]; meta: any },
      { event_id?: string; status?: string; registration_id?: string; search?: string; page?: number; limit?: number }
    >({
      query: (params) => ({
        url: "/api/b2b-meetings/meetings",
        params,
      }),
      providesTags: ["B2BMeetings"],
    }),

    requestB2BMeeting: builder.mutation<{ success: boolean; message: string; data: B2BMeetingItem }, Partial<B2BMeetingItem>>({
      query: (body) => ({
        url: "/api/b2b-meetings/request",
        method: "POST",
        body,
      }),
      invalidatesTags: ["B2BMeetings"],
    }),

    updateB2BMeetingStatus: builder.mutation<
      { success: boolean; message: string; data: B2BMeetingItem },
      { id: string; status: string; response_notes?: string; meeting_date?: string; start_time?: string; end_time?: string; venue_id?: string; slot_id?: string }
    >({
      query: ({ id, ...body }) => ({
        url: `/api/b2b-meetings/${id}/status`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: ["B2BMeetings"],
    }),

    getB2BAnalytics: builder.query<{ success: boolean; data: B2BAnalyticsData }, { event_id?: string } | void>({
      query: (params) => ({
        url: "/api/b2b-meetings/analytics",
        params: params || {},
      }),
      providesTags: ["B2BMeetings"],
    }),

    // In-App Notifications
    getNotifications: builder.query<{ success: boolean; data: EventNotificationItem[]; meta: any }, { is_read?: boolean; page?: number; limit?: number; email?: string } | void>({
      query: (params) => ({
        url: "/api/event-notifications",
        params: params || {},
      }),
      providesTags: ["Notifications"],
    }),

    getUnreadNotificationCount: builder.query<{ success: boolean; count: number }, { email?: string } | void>({
      query: (params) => ({
        url: "/api/event-notifications/unread-count",
        params: params || {},
      }),
      providesTags: ["Notifications"],
    }),

    markNotificationRead: builder.mutation<{ success: boolean; message: string }, string>({
      query: (id) => ({
        url: `/api/event-notifications/${id}/read`,
        method: "PATCH",
      }),
      invalidatesTags: ["Notifications"],
    }),

    // Personal Agenda
    getPersonalAgenda: builder.query<{ success: boolean; data: any }, { event_id: string; client_token?: string }>({
      query: (params) => ({
        url: "/api/public/event-portal/my-agenda",
        params,
      }),
    }),

    syncPersonalAgenda: builder.mutation<{ success: boolean; message: string }, { event_id: string; client_token?: string; items: any[] }>({
      query: (body) => ({
        url: "/api/public/event-portal/my-agenda/sync",
        method: "POST",
        body,
      }),
    }),

    // Unified Analytics
    getUnifiedAnalytics: builder.query<{ success: boolean; data: UnifiedEventAnalyticsData }, { event_id?: string } | void>({
      query: (params) => ({
        url: "/api/event-analytics/unified",
        params: params || {},
      }),
      providesTags: ["EventEditions", "EventAttendance", "ExhibitionAreas", "B2BMeetings"],
    }),

    // Live Operations Command Center
    getOperationsOverview: builder.query<{ success: boolean; data: OperationsOverviewData }, { event_id?: string } | void>({
      query: (params) => ({
        url: "/api/event-operations/overview",
        params: params || {},
      }),
      providesTags: ["EventEditions", "EventAttendance", "ExhibitionAreas", "B2BMeetings"],
    }),

    // Revoke Pass
    revokePass: builder.mutation<{ success: boolean; message: string; data: any }, { pass_id: string; reason?: string }>({
      query: (body) => ({
        url: "/api/event-attendance/revoke-pass",
        method: "POST",
        body,
      }),
      invalidatesTags: ["EventAttendance"],
    }),

    // Sponsorship Benefit Fulfillment
    listFulfillments: builder.query<
      { success: boolean; data: SponsorBenefitFulfillmentItem[]; meta?: any },
      { event_id?: string; status?: string; category?: string; search?: string; page?: number; limit?: number } | void
    >({
      query: (params) => ({
        url: "/api/sponsor-fulfillment",
        params: params || {},
      }),
      providesTags: ["SponsorshipLevels"],
    }),

    getFulfillmentStats: builder.query<{ success: boolean; data: SponsorFulfillmentStatsData }, { event_id?: string } | void>({
      query: (params) => ({
        url: "/api/sponsor-fulfillment/stats",
        params: params || {},
      }),
      providesTags: ["SponsorshipLevels"],
    }),

    createFulfillment: builder.mutation<{ success: boolean; message: string; data: SponsorBenefitFulfillmentItem }, Partial<SponsorBenefitFulfillmentItem>>({
      query: (body) => ({
        url: "/api/sponsor-fulfillment",
        method: "POST",
        body,
      }),
      invalidatesTags: ["SponsorshipLevels"],
    }),

    updateFulfillmentStatus: builder.mutation<
      { success: boolean; message: string; data: SponsorBenefitFulfillmentItem },
      { id: string; status?: string; evidence_url?: string; evidence_notes?: string; notes?: string }
    >({
      query: ({ id, ...body }) => ({
        url: `/api/sponsor-fulfillment/${id}`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: ["SponsorshipLevels"],
    }),

    // Feedback & Evaluations
    listFeedbacks: builder.query<
      { success: boolean; data: EventFeedbackItem[]; meta?: any },
      { event_id?: string; feedback_type?: string; session_id?: string; page?: number; limit?: number } | void
    >({
      query: (params) => ({
        url: "/api/event-feedback",
        params: params || {},
      }),
      providesTags: ["EventEditions"],
    }),

    getFeedbackStats: builder.query<{ success: boolean; data: EventFeedbackStatsData }, { event_id?: string } | void>({
      query: (params) => ({
        url: "/api/event-feedback/stats",
        params: params || {},
      }),
      providesTags: ["EventEditions"],
    }),

    getExecutiveReport: builder.query<{ success: boolean; data: ExecutivePostEventReportData }, { event_id?: string } | void>({
      query: (params) => ({
        url: "/api/event-feedback/post-event-reports/executive",
        params: params || {},
      }),
      providesTags: ["EventEditions", "EventAttendance", "ExhibitionAreas", "B2BMeetings"],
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
  useGetPublicFloorPlanQuery,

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

  useGetDigitalPassQuery,
  useGetAttendanceStatsQuery,
  useListEventPassesQuery,
  useListCheckInLogsQuery,
  useScanCheckInMutation,
  useIssuePassMutation,
  useRevokePassMutation,

  useGetB2BCompaniesQuery,
  useListB2BMeetingsQuery,
  useRequestB2BMeetingMutation,
  useUpdateB2BMeetingStatusMutation,
  useGetB2BAnalyticsQuery,

  useGetNotificationsQuery,
  useGetUnreadNotificationCountQuery,
  useMarkNotificationReadMutation,

  useGetPersonalAgendaQuery,
  useSyncPersonalAgendaMutation,

  useGetUnifiedAnalyticsQuery,
  useGetOperationsOverviewQuery,
  useListFulfillmentsQuery,
  useGetFulfillmentStatsQuery,
  useCreateFulfillmentMutation,
  useUpdateFulfillmentStatusMutation,
  useListFeedbacksQuery,
  useGetFeedbackStatsQuery,
  useGetExecutiveReportQuery,
} = eventManagementApi;

export type {
  OperationsOverviewData,
  SponsorBenefitFulfillmentItem,
  SponsorFulfillmentStatsData,
  EventFeedbackItem,
  EventFeedbackStatsData,
  ExecutivePostEventReportData,
} from "../types/eventManagement";

