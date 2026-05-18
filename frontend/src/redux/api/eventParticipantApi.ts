import { baseApi } from "../baseApi";
import { EventParticipant, RegisterParticipantsPayload } from "../types/event";
import type { PaginatedResponse, PaginationParams } from "../types/pagination";
import { transformPaginated } from "../utils/paginatedResponse";

export const eventParticipantApi = baseApi.injectEndpoints({
    endpoints: (builder) => ({
        registerParticipants: builder.mutation<{ registered: EventParticipant[]; errors: any[] }, RegisterParticipantsPayload>({
            query: (body) => ({
                url: "/event-participants/register",
                method: "POST",
                body,
            }),
            transformResponse: (response: any) => response.data,
            invalidatesTags: ["Participants", "Schedules"],
        }),

        getMyParticipations: builder.query<EventParticipant[], void>({
            query: () => "/event-participants/me/list",
            transformResponse: (response: any): EventParticipant[] => response.data ?? [],
            providesTags: ["Participants"],
        }),

        getScheduleParticipants: builder.query<
            PaginatedResponse<EventParticipant>,
            {
                schedule_id: string;
                structure_id?: string;
                invitation_status?: string;
                attendance_status?: string;
                is_checked_in?: boolean;
                absence_permission_status?: "permitted" | "not_permitted";
            } & PaginationParams
        >({
            query: ({ schedule_id, ...params }) => ({
                url: `/event-participants/schedule/${schedule_id}`,
                params,
            }),
            transformResponse: (response: any): PaginatedResponse<EventParticipant> =>
                transformPaginated<EventParticipant>(response),
            providesTags: ["Participants"],
        }),

        getParticipantById: builder.query<EventParticipant, string>({
            query: (id) => `/event-participants/${id}`,
            transformResponse: (response: any): EventParticipant => response.data,
            providesTags: (_r, _e, id) => [{ type: "Participants", id }],
        }),

        updateInvitationStatus: builder.mutation<EventParticipant, { id: string; invitation_status: string }>({
            query: ({ id, invitation_status }) => ({
                url: `/event-participants/${id}/invitation-status`,
                method: "PATCH",
                body: { invitation_status },
            }),
            transformResponse: (response: any): EventParticipant => response.data,
            invalidatesTags: (_r, _e, { id }) => [{ type: "Participants", id }, "Participants"],
        }),

        getParticipantQRCode: builder.query<any, string>({
            query: (id) => `/event-participants/${id}/qr-code`,
            transformResponse: (response: any) => response.data,
        }),
        
        getParticipantByToken: builder.query<EventParticipant, string>({
            query: (token) => `/event-participants/token/${token}`,
            transformResponse: (response: any): EventParticipant => response.data,
        }),

        removeParticipant: builder.mutation<{ message: string }, string>({
            query: (id) => ({
                url: `/event-participants/${id}`,
                method: "DELETE",
            }),
            invalidatesTags: ["Participants", "Schedules"],
        }),

        broadcastInvitation: builder.mutation<{ message: string }, string>({
            query: (id) => ({
                url: `/event-participants/${id}/broadcast-invitation`,
                method: "POST",
            }),
            invalidatesTags: (_r, _e, id) => [{ type: "Participants", id }, "Participants"],
        }),
    }),
});

export const {
    useRegisterParticipantsMutation,
    useGetMyParticipationsQuery,
    useGetScheduleParticipantsQuery,
    useGetParticipantByIdQuery,
    useUpdateInvitationStatusMutation,
    useGetParticipantQRCodeQuery,
    useGetParticipantByTokenQuery,
    useRemoveParticipantMutation,
    useBroadcastInvitationMutation,
} = eventParticipantApi;
