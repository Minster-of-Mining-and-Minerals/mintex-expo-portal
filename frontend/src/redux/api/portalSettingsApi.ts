import { baseApi } from "../baseApi";

export type PortalSettings = {
  settings_id: string;
  past_event_registration_enabled: boolean;
  updated_at: string | null;
};

export type PublicPortalConfig = {
  past_event_registration_enabled: boolean;
};

export type PastRegistrationEventOption = {
  event_id: string;
  title: string;
  structure_id: string;
};

export type PastPortalSubmission = {
  schedule_id: string;
  event_id: string;
  event_title: string | null;
  topic: string | null;
  presenter: string;
  submitter_name: string | null;
  start_date: string;
  end_date: string;
  status: string;
  closure_status: string;
  created_at: string;
  attachments_count: number;
  recording: {
    attachment_id: string;
    file_name: string;
    file_path: string;
    url: string;
  } | null;
  photos: Array<{
    attachment_id: string;
    file_name: string;
    file_path: string;
    url: string;
  }>;
};

export type PastPortalSubmissionsResponse = {
  success: boolean;
  data: PastPortalSubmission[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

export type SubmitPastEventRegistrationBody = {
  event_id: string;
  topic: string;
  presenter: string;
  session_date: string;
  start_time: string;
  end_time: string;
  submitter_name: string;
  files: File[];
};

export const portalSettingsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getPortalSettings: builder.query<
      { success: boolean; data: PortalSettings },
      void
    >({
      query: () => "/portal-settings",
      providesTags: ["PortalSettings"],
    }),
    getPublicPortalConfig: builder.query<
      { success: boolean; data: PublicPortalConfig },
      void
    >({
      query: () => "/portal-settings/public",
      providesTags: ["PortalSettings"],
    }),
    updatePortalSettings: builder.mutation<
      { success: boolean; data: PortalSettings; message: string },
      { past_event_registration_enabled: boolean }
    >({
      query: (body) => ({
        url: "/portal-settings",
        method: "PUT",
        body,
      }),
      invalidatesTags: ["PortalSettings"],
    }),
    getPastPortalSubmissions: builder.query<
      PastPortalSubmissionsResponse,
      { page?: number; limit?: number; search?: string; event_id?: string }
    >({
      query: (params) => ({
        url: "/portal-settings/past-registrations",
        params,
      }),
      providesTags: ["PortalSettings"],
    }),
    getPastRegistrationConfig: builder.query<
      { success: boolean; data: { enabled: boolean } },
      void
    >({
      query: () => "/public/past-event-registration/config",
    }),
    getPastRegistrationEvents: builder.query<
      { success: boolean; data: PastRegistrationEventOption[] },
      void
    >({
      query: () => "/public/past-event-registration/events",
    }),
    submitPastEventRegistration: builder.mutation<
      { success: boolean; message: string },
      SubmitPastEventRegistrationBody
    >({
      query: (data) => {
        const formData = new FormData();
        formData.append("event_id", data.event_id);
        formData.append("topic", data.topic);
        formData.append("presenter", data.presenter);
        formData.append("session_date", data.session_date);
        formData.append("start_time", data.start_time);
        formData.append("end_time", data.end_time);
        formData.append("submitter_name", data.submitter_name);
        data.files.forEach((file) => formData.append("files", file));

        return {
          url: "/public/past-event-registration",
          method: "POST",
          body: formData,
          prepareHeaders: (headers: Headers) => {
            headers.delete("content-type");
            return headers;
          },
        };
      },
    }),
  }),
  overrideExisting: false,
});

export const {
  useGetPortalSettingsQuery,
  useGetPublicPortalConfigQuery,
  useUpdatePortalSettingsMutation,
  useGetPastPortalSubmissionsQuery,
  useGetPastRegistrationConfigQuery,
  useGetPastRegistrationEventsQuery,
  useSubmitPastEventRegistrationMutation,
} = portalSettingsApi;
