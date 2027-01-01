import { baseApi } from "../baseApi";

/* ─── Contact messages ─────────────────────────────────────────────────────── */

export const CONTACT_TOPICS = [
  { value: "GENERAL", label: "General question" },
  { value: "REGISTRATION", label: "Registration" },
  { value: "EXHIBITING", label: "Exhibiting / booths" },
  { value: "SPONSORSHIP", label: "Sponsorship" },
  { value: "MEDIA", label: "Media & press" },
  { value: "TECHNICAL", label: "Website problem" },
] as const;

export type ContactTopic = (typeof CONTACT_TOPICS)[number]["value"];
export type ContactMessageStatus = "NEW" | "READ" | "REPLIED" | "ARCHIVED";

export type SubmitContactMessageBody = {
  first_name: string;
  last_name?: string;
  email: string;
  phone?: string;
  organization?: string;
  topic: ContactTopic;
  message: string;
  locale?: string;
  /** Honeypot: hidden from people, must stay empty. */
  website?: string;
};

export type ContactMessage = {
  message_id: string;
  first_name: string;
  last_name: string | null;
  email: string;
  phone: string | null;
  organization: string | null;
  topic: ContactTopic;
  message: string;
  locale: string | null;
  status: ContactMessageStatus;
  admin_notes: string | null;
  handled_at: string | null;
  handler: { user_id: string; name: string } | null;
  created_at: string;
};

type Pagination = { total: number; page: number; limit: number; totalPages: number };

export type ContactMessageList = {
  success: boolean;
  data: ContactMessage[];
  counts: Record<ContactMessageStatus, number>;
  pagination: Pagination;
};

/* ─── Newsletter ──────────────────────────────────────────────────────────── */

export type SubscriberStatus = "SUBSCRIBED" | "UNSUBSCRIBED";

export type NewsletterSubscriber = {
  subscriber_id: string;
  email: string;
  status: SubscriberStatus;
  source: string | null;
  locale: string | null;
  subscribed_at: string | null;
  unsubscribed_at: string | null;
  created_at: string;
};

export type SubscriberList = {
  success: boolean;
  data: NewsletterSubscriber[];
  counts: Record<SubscriberStatus, number>;
  pagination: Pagination;
};

/* ─── Public sponsors ─────────────────────────────────────────────────────── */

export type PublicSponsorTier = {
  level: {
    id: string;
    name: string;
    slug: string;
    badge_text: string | null;
    color_scheme: string | null;
    display_order: number | null;
  };
  sponsors: {
    id: string;
    name: string;
    logo_url: string | null;
    website: string | null;
    exhibitor_slug: string | null;
  }[];
};

/* ─── News bar announcements ──────────────────────────────────────────────── */
export type PublicNewsAnnouncement = {
  announcement_id: string;
  tag_en: string | null;
  tag_am: string | null;
  text_en: string;
  text_am: string | null;
  link_url: string | null;
};
export type NewsAnnouncement = PublicNewsAnnouncement & {
  starts_at: string | null;
  ends_at: string | null;
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
  creator: { user_id: string; full_name: string } | null;
};
export type NewsAnnouncementBody = Partial<
  Pick<NewsAnnouncement, "tag_en" | "tag_am" | "text_en" | "text_am" | "link_url" | "starts_at" | "ends_at" | "is_active">
>;
/** Field-level errors the API returns with a 400. */
export type FieldErrors = Partial<Record<keyof NewsAnnouncementBody, string>>;

/* ─── Past editions (Gallery + home "Previous editions") ───────────────────── */
export type PastEdition = {
  edition_id: string;
  year: number;
  title: string;
  description: string | null;
  /** Ordered photo paths; the first one is the cover. */
  images: string[];
  is_published?: boolean;
  created_at?: string;
  updated_at?: string;
};
export type PastEditionsSettings = {
  video_url: string | null;
  poster_url: string | null;
  watch_url: string | null;
  watch_label: string | null;
  figure_value: string | null;
  figure_label: string | null;
  intro_text: string | null;
};
export type PastEditionsPayload = { editions: PastEdition[]; settings: PastEditionsSettings };
export type PastEditionBody = Partial<Pick<PastEdition, "year" | "title" | "description" | "images" | "is_published">>;
export type PastEditionErrors = Partial<Record<keyof PastEditionBody, string>>;
export type PastEditionsSettingsErrors = Partial<Record<keyof PastEditionsSettings, string>>;

/* ─── FAQs (Help page + home "FAQs" section) ──────────────────────────────── */
export const FAQ_AUDIENCES = ["visitors", "exhibitors", "sponsors"] as const;
export type FaqAudience = (typeof FAQ_AUDIENCES)[number];
export type Faq = {
  faq_id: string;
  question: string;
  /** Plain text: [text](/path) is a link; {event_title}, {event_dates}, {event_venue} are filled in. */
  answer: string;
  audiences: FaqAudience[];
  show_on_home: boolean;
  is_published?: boolean;
  sort_order?: number;
  created_at?: string;
  updated_at?: string;
};
export type FaqBody = Pick<Faq, "question" | "answer" | "audiences" | "show_on_home"> & { is_published: boolean };
export type FaqErrors = Partial<Record<keyof FaqBody, string>>;
const FAQ_TAGS = [{ type: "Faqs" as const, id: "LIST" }, { type: "Faqs" as const, id: "PUBLIC" }];

export const websiteApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // Public (listed in PUBLIC_API_ENDPOINTS, so no token is sent)
    submitContactMessage: builder.mutation<{ success: boolean; message: string }, SubmitContactMessageBody>({
      query: (body) => ({ url: "/public/contact-messages", method: "POST", body }),
      invalidatesTags: [{ type: "ContactMessages", id: "LIST" }],
    }),
    subscribeNewsletter: builder.mutation<
      { success: boolean; message: string },
      { email: string; locale?: string; source?: string; website?: string }
    >({
      query: (body) => ({ url: "/public/newsletter/subscribe", method: "POST", body }),
    }),
    getPublicNewsAnnouncements: builder.query<{ success: boolean; data: PublicNewsAnnouncement[] }, void>({
      query: () => "/public/news-announcements",
      providesTags: [{ type: "NewsAnnouncements", id: "PUBLIC" }],
    }),
    getPublicSponsors: builder.query<{ success: boolean; data: PublicSponsorTier[]; total: number }, void>({
      query: () => "/public/sponsorship/sponsors",
      providesTags: [{ type: "PublicSponsors", id: "LIST" }],
    }),

    // Admin
    getContactMessages: builder.query<
      ContactMessageList,
      { status?: string; topic?: string; search?: string; page?: number; limit?: number }
    >({
      query: (params) => ({ url: "/admin/contact-messages", params }),
      providesTags: [{ type: "ContactMessages", id: "LIST" }],
    }),
    updateContactMessage: builder.mutation<
      { success: boolean; data: ContactMessage },
      { id: string; status?: ContactMessageStatus; admin_notes?: string | null }
    >({
      query: ({ id, ...body }) => ({ url: `/admin/contact-messages/${id}`, method: "PATCH", body }),
      invalidatesTags: [{ type: "ContactMessages", id: "LIST" }],
    }),
    getNewsletterSubscribers: builder.query<
      SubscriberList,
      { status?: string; search?: string; page?: number; limit?: number }
    >({
      query: (params) => ({ url: "/admin/newsletter-subscribers", params }),
      providesTags: [{ type: "NewsletterSubscribers", id: "LIST" }],
    }),
    updateNewsletterSubscriber: builder.mutation<
      { success: boolean; data: NewsletterSubscriber },
      { id: string; status: SubscriberStatus }
    >({
      query: ({ id, ...body }) => ({ url: `/admin/newsletter-subscribers/${id}`, method: "PATCH", body }),
      invalidatesTags: [{ type: "NewsletterSubscribers", id: "LIST" }],
    }),
    getNewsAnnouncements: builder.query<{ success: boolean; data: NewsAnnouncement[] }, void>({
      query: () => "/admin/news-announcements",
      providesTags: [{ type: "NewsAnnouncements", id: "LIST" }],
    }),
    createNewsAnnouncement: builder.mutation<{ success: boolean; message: string; data: NewsAnnouncement }, NewsAnnouncementBody>({
      query: (body) => ({ url: "/admin/news-announcements", method: "POST", body }),
      invalidatesTags: [{ type: "NewsAnnouncements", id: "LIST" }, { type: "NewsAnnouncements", id: "PUBLIC" }],
    }),
    updateNewsAnnouncement: builder.mutation<
      { success: boolean; message: string; data: NewsAnnouncement },
      NewsAnnouncementBody & { id: string }
    >({
      query: ({ id, ...body }) => ({ url: `/admin/news-announcements/${id}`, method: "PATCH", body }),
      invalidatesTags: [{ type: "NewsAnnouncements", id: "LIST" }, { type: "NewsAnnouncements", id: "PUBLIC" }],
    }),
    reorderNewsAnnouncements: builder.mutation<{ success: boolean; message: string }, { ids: string[] }>({
      query: (body) => ({ url: "/admin/news-announcements/order", method: "PUT", body }),
      invalidatesTags: [{ type: "NewsAnnouncements", id: "LIST" }, { type: "NewsAnnouncements", id: "PUBLIC" }],
    }),
    deleteNewsAnnouncement: builder.mutation<{ success: boolean; message: string }, string>({
      query: (id) => ({ url: `/admin/news-announcements/${id}`, method: "DELETE" }),
      invalidatesTags: [{ type: "NewsAnnouncements", id: "LIST" }, { type: "NewsAnnouncements", id: "PUBLIC" }],
    }),
    getPublicPastEditions: builder.query<{ success: boolean; data: PastEditionsPayload }, void>({
      query: () => "/public/past-editions",
      providesTags: [{ type: "PastEditions", id: "PUBLIC" }],
    }),
    getPastEditions: builder.query<{ success: boolean; data: PastEditionsPayload }, void>({
      query: () => "/admin/past-editions",
      providesTags: [{ type: "PastEditions", id: "LIST" }],
    }),
    createPastEdition: builder.mutation<{ success: boolean; message: string; data: PastEdition }, PastEditionBody>({
      query: (body) => ({ url: "/admin/past-editions", method: "POST", body }),
      invalidatesTags: [{ type: "PastEditions", id: "LIST" }, { type: "PastEditions", id: "PUBLIC" }],
    }),
    updatePastEdition: builder.mutation<{ success: boolean; message: string; data: PastEdition }, PastEditionBody & { id: string }>({
      query: ({ id, ...body }) => ({ url: `/admin/past-editions/${id}`, method: "PATCH", body }),
      invalidatesTags: [{ type: "PastEditions", id: "LIST" }, { type: "PastEditions", id: "PUBLIC" }],
    }),
    deletePastEdition: builder.mutation<{ success: boolean; message: string }, string>({
      query: (id) => ({ url: `/admin/past-editions/${id}`, method: "DELETE" }),
      invalidatesTags: [{ type: "PastEditions", id: "LIST" }, { type: "PastEditions", id: "PUBLIC" }],
    }),
    updatePastEditionsSettings: builder.mutation<
      { success: boolean; message: string; data: PastEditionsSettings },
      Partial<PastEditionsSettings>
    >({
      query: (body) => ({ url: "/admin/past-editions-settings", method: "PUT", body }),
      invalidatesTags: [{ type: "PastEditions", id: "LIST" }, { type: "PastEditions", id: "PUBLIC" }],
    }),
    getPublicFaqs: builder.query<Faq[], void>({
      query: () => "/public/faqs",
      transformResponse: (r: { data?: Faq[] }) => r.data ?? [],
      providesTags: [{ type: "Faqs", id: "PUBLIC" }],
    }),
    getFaqs: builder.query<Faq[], void>({
      query: () => "/admin/faqs",
      transformResponse: (r: { data?: Faq[] }) => r.data ?? [],
      providesTags: [{ type: "Faqs", id: "LIST" }],
    }),
    createFaq: builder.mutation<{ success: boolean; data: Faq }, FaqBody>({
      query: (body) => ({ url: "/admin/faqs", method: "POST", body }),
      invalidatesTags: FAQ_TAGS,
    }),
    updateFaq: builder.mutation<{ success: boolean; data: Faq }, Partial<FaqBody> & { id: string }>({
      query: ({ id, ...body }) => ({ url: `/admin/faqs/${id}`, method: "PATCH", body }),
      invalidatesTags: FAQ_TAGS,
    }),
    reorderFaqs: builder.mutation<{ success: boolean }, string[]>({
      query: (ids) => ({ url: "/admin/faqs/order", method: "PUT", body: { ids } }),
      invalidatesTags: FAQ_TAGS,
    }),
    deleteFaq: builder.mutation<{ success: boolean }, string>({
      query: (id) => ({ url: `/admin/faqs/${id}`, method: "DELETE" }),
      invalidatesTags: FAQ_TAGS,
    }),
    exportNewsletterSubscribers: builder.mutation<Blob, { status?: string; search?: string }>({
      query: (params) => ({
        url: "/admin/newsletter-subscribers/export",
        method: "GET",
        params,
        responseHandler: (response) => response.blob(),
        cache: "no-cache",
      }),
    }),
  }),
  overrideExisting: false,
});

export const {
  useGetPublicFaqsQuery,
  useGetFaqsQuery,
  useCreateFaqMutation,
  useUpdateFaqMutation,
  useReorderFaqsMutation,
  useDeleteFaqMutation,
  useGetPublicPastEditionsQuery,
  useGetPastEditionsQuery,
  useCreatePastEditionMutation,
  useUpdatePastEditionMutation,
  useDeletePastEditionMutation,
  useUpdatePastEditionsSettingsMutation,
  useSubmitContactMessageMutation,
  useSubscribeNewsletterMutation,
  useGetPublicSponsorsQuery,
  useGetContactMessagesQuery,
  useUpdateContactMessageMutation,
  useGetNewsletterSubscribersQuery,
  useUpdateNewsletterSubscriberMutation,
  useExportNewsletterSubscribersMutation,
  useGetPublicNewsAnnouncementsQuery,
  useGetNewsAnnouncementsQuery,
  useCreateNewsAnnouncementMutation,
  useUpdateNewsAnnouncementMutation,
  useReorderNewsAnnouncementsMutation,
  useDeleteNewsAnnouncementMutation,
} = websiteApi;
