import { baseApi } from "../baseApi";
import { CheckInLog, CheckInPayload } from "../types/event";

export const checkInApi = baseApi.injectEndpoints({
    endpoints: (builder) => ({
        checkInByQR: builder.mutation<{ message: string; data: any }, CheckInPayload>({
            query: (body) => ({
                url: "/check-in/qr",
                method: "POST",
                body,
            }),
            transformResponse: (response: any) => response,
            invalidatesTags: ["Participants", "CheckInLogs"],
        }),

        checkInByCode: builder.mutation<{ message: string; data: any }, CheckInPayload>({
            query: (body) => ({
                url: "/check-in/code",
                method: "POST",
                body,
            }),
            transformResponse: (response: any) => response,
            invalidatesTags: ["Participants", "CheckInLogs"],
        }),

        getScheduleCheckInLogs: builder.query<CheckInLog[], { schedule_id: string; from_date?: string; to_date?: string; scan_result?: string }>({
            query: ({ schedule_id, ...params }) => ({
                url: `/check-in/schedule/${schedule_id}/logs`,
                params,
            }),
            transformResponse: (response: any): CheckInLog[] => response.data ?? [],
            providesTags: ["CheckInLogs"],
        }),

        getParticipantCheckInStatus: builder.query<any, { user_id: string; schedule_id: string }>({
            query: ({ user_id, schedule_id }) => `/check-in/status/user/${user_id}/schedule/${schedule_id}`,
            transformResponse: (response: any) => response.data,
            providesTags: (_r, _e, { user_id, schedule_id }) => [{ type: "Participants", id: `${user_id}-${schedule_id}` }],
        }),

        getCheckInStatistics: builder.query<any, string>({
            query: (schedule_id) => `/check-in/schedule/${schedule_id}/stats`,
            transformResponse: (response: any) => response.data,
            providesTags: (_r, _e, id) => [{ type: "CheckInLogs", id }],
        }),
    }),
});

export const {
    useCheckInByQRMutation,
    useCheckInByCodeMutation,
    useGetScheduleCheckInLogsQuery,
    useGetParticipantCheckInStatusQuery,
    useGetCheckInStatisticsQuery,
} = checkInApi;
