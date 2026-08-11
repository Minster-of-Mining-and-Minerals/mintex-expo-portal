import { baseApi } from "../baseApi";

export type NotificationMode = "EMAIL_ONLY" | "SMS_ONLY" | "EMAIL_SMS";
export type SmsProvider = "SMS_GATEWAY";

export type NotificationSettings = {
  settings_id: string;
  notification_mode: NotificationMode;
  sms_provider: SmsProvider;
  email_provider: string;
  email_enabled: boolean;
  sms_enabled: boolean;
  updated_at: string | null;
};

export type UpdateNotificationSettingsBody = {
  notification_mode?: NotificationMode;
  sms_provider?: SmsProvider;
  email_provider?: string;
};

export type NotificationLogEntry = {
  log_id: string;
  channel: string;
  provider: string;
  recipient: string;
  subject: string | null;
  message: string;
  status: string;
  error: string | null;
  notification_type: string | null;
  sent_at: string | null;
  created_at: string;
  provider_message_id?: string | null;
  provider_status?: string | null;
  provider_error_code?: string | null;
  retry_count?: number;
  failed_at?: string | null;
  submitted_at?: string | null;
};

export type TestSmsResponse = {
  success: boolean;
  message?: string;
  response?: string;
  messageId?: string | null;
  provider?: string;
  error?: string;
};

export const notificationSettingsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getNotificationSettings: builder.query<
      { success: boolean; data: NotificationSettings },
      void
    >({
      query: () => "/notification-settings",
      providesTags: [{ type: "NotificationSettings", id: "CURRENT" }],
    }),
    updateNotificationSettings: builder.mutation<
      { success: boolean; message?: string; data: NotificationSettings },
      UpdateNotificationSettingsBody
    >({
      query: (body) => ({
        url: "/notification-settings",
        method: "PUT",
        body,
      }),
      invalidatesTags: [{ type: "NotificationSettings", id: "CURRENT" }],
    }),
    sendTestNotification: builder.mutation<
      TestSmsResponse,
      {
        channel: "EMAIL" | "SMS";
        recipient?: string;
        phone?: string;
        message?: string;
      }
    >({
      query: (body) => ({
        url: "/notification-settings/test",
        method: "POST",
        body,
      }),
      invalidatesTags: [{ type: "NotificationLogs", id: "LIST" }],
    }),
    sendAdminTestSms: builder.mutation<
      TestSmsResponse,
      { phone: string; message: string }
    >({
      query: (body) => ({
        url: "/admin/test-sms",
        method: "POST",
        body,
      }),
      invalidatesTags: [{ type: "NotificationLogs", id: "LIST" }],
    }),
    getNotificationLogs: builder.query<
      {
        success: boolean;
        data: NotificationLogEntry[];
        meta?: { total: number; page: number; limit: number };
      },
      { page?: number; limit?: number; channel?: string; status?: string }
    >({
      query: (params) => ({
        url: "/notification-settings/logs",
        params,
      }),
      providesTags: [{ type: "NotificationLogs", id: "LIST" }],
    }),
  }),
  overrideExisting: false,
});

export const {
  useGetNotificationSettingsQuery,
  useUpdateNotificationSettingsMutation,
  useSendTestNotificationMutation,
  useSendAdminTestSmsMutation,
  useGetNotificationLogsQuery,
} = notificationSettingsApi;
