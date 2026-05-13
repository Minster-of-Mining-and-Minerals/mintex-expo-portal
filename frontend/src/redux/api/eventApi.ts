import { baseApi } from "../baseApi";
import { Event, CreateEventPayload, UpdateEventPayload } from "../types/event";

export const eventApi = baseApi.injectEndpoints({
    endpoints: (builder) => ({
        getEvents: builder.query<Event[], { structure_id?: string; is_active?: boolean; search?: string } | void>({
            query: (params) => ({
                url: "/events",
                params: params || {},
            }),
            transformResponse: (response: any): Event[] => response.data ?? [],
            providesTags: ["Events"],
        }),

        getEventById: builder.query<Event, string>({
            query: (id) => `/events/${id}`,
            transformResponse: (response: any): Event => response.data,
            providesTags: (_r, _e, id) => [{ type: "Events", id }],
        }),

        createEvent: builder.mutation<Event, CreateEventPayload>({
            query: (body) => ({
                url: "/events",
                method: "POST",
                body,
            }),
            transformResponse: (response: any): Event => response.data,
            invalidatesTags: ["Events"],
        }),

        updateEvent: builder.mutation<Event, { id: string; data: UpdateEventPayload }>({
            query: ({ id, data }) => ({
                url: `/events/${id}`,
                method: "PUT",
                body: data,
            }),
            transformResponse: (response: any): Event => response.data,
            invalidatesTags: (_r, _e, { id }) => [{ type: "Events", id }, "Events"],
        }),

        deleteEvent: builder.mutation<{ message: string }, string>({
            query: (id) => ({
                url: `/events/${id}`,
                method: "DELETE",
            }),
            invalidatesTags: ["Events"],
        }),

        toggleEventStatus: builder.mutation<Event, { id: string; is_active: boolean }>({
            query: ({ id, is_active }) => ({
                url: `/events/${id}/toggle-status`,
                method: "PATCH",
                body: { is_active },
            }),
            invalidatesTags: (_r, _e, { id }) => [{ type: "Events", id }, "Events"],
        }),
    }),
});

export const {
    useGetEventsQuery,
    useGetEventByIdQuery,
    useCreateEventMutation,
    useUpdateEventMutation,
    useDeleteEventMutation,
    useToggleEventStatusMutation,
} = eventApi;
