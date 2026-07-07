import { baseApi } from "../baseApi";
import { SessionClosureData } from "../types/event";

export const sessionClosureApi = baseApi.injectEndpoints({
    endpoints: (builder) => ({
        getSessionClosure: builder.query<SessionClosureData, string>({
            query: (scheduleId) => `/event-schedules/${scheduleId}/closure`,
            transformResponse: (response: { data: SessionClosureData }) => response.data,
            providesTags: (_r, _e, scheduleId) => [
                { type: "Schedules", id: scheduleId },
                "SessionClosure",
            ],
        }),

        uploadSessionRecording: builder.mutation<
            SessionClosureData,
            { scheduleId: string; attachment_id: string }
        >({
            query: ({ scheduleId, attachment_id }) => ({
                url: `/event-schedules/${scheduleId}/closure/recording`,
                method: "POST",
                body: { attachment_id },
            }),
            transformResponse: (response: { data: SessionClosureData }) => response.data,
            invalidatesTags: (_r, _e, { scheduleId }) => [
                { type: "Schedules", id: scheduleId },
                "SessionClosure",
            ],
        }),

        uploadSessionPhotos: builder.mutation<
            SessionClosureData,
            { scheduleId: string; structure_id: string; attachment_ids: string[] }
        >({
            query: ({ scheduleId, structure_id, attachment_ids }) => ({
                url: `/event-schedules/${scheduleId}/closure/photos`,
                method: "POST",
                body: { structure_id, attachment_ids },
            }),
            transformResponse: (response: { data: SessionClosureData }) => response.data,
            invalidatesTags: (_r, _e, { scheduleId }) => [
                { type: "Schedules", id: scheduleId },
                "SessionClosure",
            ],
        }),

        finalizeSessionClosure: builder.mutation<SessionClosureData, string>({
            query: (scheduleId) => ({
                url: `/event-schedules/${scheduleId}/closure/finalize`,
                method: "POST",
            }),
            transformResponse: (response: { data: SessionClosureData }) => response.data,
            invalidatesTags: (_r, _e, scheduleId) => [
                { type: "Schedules", id: scheduleId },
                "SessionClosure",
            ],
        }),

        uploadReferenceDocuments: builder.mutation<
            SessionClosureData,
            { scheduleId: string; attachment_ids: string[] }
        >({
            query: ({ scheduleId, attachment_ids }) => ({
                url: `/event-schedules/${scheduleId}/closure/reference-documents`,
                method: "POST",
                body: { attachment_ids },
            }),
            transformResponse: (response: { data: SessionClosureData }) => response.data,
            invalidatesTags: (_r, _e, { scheduleId }) => [
                { type: "Schedules", id: scheduleId },
                "SessionClosure",
            ],
        }),
    }),
});

export const {
    useGetSessionClosureQuery,
    useUploadSessionRecordingMutation,
    useUploadSessionPhotosMutation,
    useUploadReferenceDocumentsMutation,
    useFinalizeSessionClosureMutation,
} = sessionClosureApi;
