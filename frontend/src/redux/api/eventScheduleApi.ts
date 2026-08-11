import { baseApi } from "../baseApi";
import { EventSchedule, CreateSchedulePayload, UpdateSchedulePayload } from "../types/event";
import type { PaginatedResponse, PaginationParams } from "../types/pagination";
import { transformPaginated } from "../utils/paginatedResponse";

export const eventScheduleApi = baseApi.injectEndpoints({
    endpoints: (builder) => ({
        getSchedules: builder.query<
            PaginatedResponse<EventSchedule>,
            ({
                event_id?: string;
                status?: string;
                session_link?: string;
                from_date?: string;
                to_date?: string;
            } & PaginationParams) | void
        >({
            query: (params) => ({
                url: "/event-schedules",
                params: params || {},
            }),
            transformResponse: (response: any): PaginatedResponse<EventSchedule> =>
                transformPaginated<EventSchedule>(response),
            providesTags: ["Schedules"],
        }),

        getScheduleById: builder.query<EventSchedule, string>({
            query: (id) => `/event-schedules/${id}`,
            transformResponse: (response: any): EventSchedule => response.data,
            providesTags: (_r, _e, id) => [{ type: "Schedules", id }],
        }),

        createSchedule: builder.mutation<
            EventSchedule & {
                broadcast?: {
                    registered_count: number;
                    skipped_count: number;
                    error_count: number;
                };
            },
            CreateSchedulePayload
        >({
            query: (body) => ({
                url: "/event-schedules",
                method: "POST",
                body,
            }),
            transformResponse: (response: any) => ({
                ...response.data,
                broadcast: response.broadcast,
            }),
            invalidatesTags: ["Schedules", "Events", "Participants"],
        }),

        updateSchedule: builder.mutation<EventSchedule, { id: string; data: UpdateSchedulePayload }>({
            query: ({ id, data }) => ({
                url: `/event-schedules/${id}`,
                method: "PUT",
                body: data,
            }),
            transformResponse: (response: any): EventSchedule => response.data,
            invalidatesTags: (_r, _e, { id }) => [{ type: "Schedules", id }, "Schedules", "Events"],
        }),

        deleteSchedule: builder.mutation<{ message: string }, string>({
            query: (id) => ({
                url: `/event-schedules/${id}`,
                method: "DELETE",
            }),
            invalidatesTags: ["Schedules", "Events"],
        }),

        updateScheduleStatus: builder.mutation<EventSchedule, { id: string; status: string }>({
            query: ({ id, status }) => ({
                url: `/event-schedules/${id}/status`,
                method: "PATCH",
                body: { status },
            }),
            invalidatesTags: (_r, _e, { id }) => [{ type: "Schedules", id }, "Schedules"],
        }),

        updateSchedulePublication: builder.mutation<
            EventSchedule,
            { id: string; publication_status: "DRAFT" | "PUBLISHED" }
        >({
            query: ({ id, publication_status }) => ({
                url: `/event-schedules/${id}/publication`,
                method: "PATCH",
                body: { publication_status },
            }),
            transformResponse: (response: any): EventSchedule => response.data,
            invalidatesTags: (_r, _e, { id }) => [{ type: "Schedules", id }, "Schedules"],
        }),

        getFailedSmsCount: builder.query<{ count: number }, string>({
            query: (id) => `/event-schedules/${id}/failed-sms-count`,
            transformResponse: (response: any) => response.data,
        }),

        resendFailedSms: builder.mutation<{ eligibleCount: number; queuedCount: number; skippedCount: number }, string>({
            query: (id) => ({
                url: `/event-schedules/${id}/resend-failed-sms`,
                method: "POST",
            }),
            transformResponse: (response: any) => response.data,
            invalidatesTags: ["Participants"],
        }),
    }),
});

export const {
    useGetSchedulesQuery,
    useGetScheduleByIdQuery,
    useCreateScheduleMutation,
    useUpdateScheduleMutation,
    useDeleteScheduleMutation,
    useUpdateScheduleStatusMutation,
    useUpdateSchedulePublicationMutation,
    useGetFailedSmsCountQuery,
    useResendFailedSmsMutation,
} = eventScheduleApi;
