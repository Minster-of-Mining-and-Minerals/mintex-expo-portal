import { baseApi } from "../baseApi";
import { AttendancePermissionCategory, EventParticipant } from "../types/event";

export const absencePermissionApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getAbsencePermissionCategories: builder.query<
      AttendancePermissionCategory[],
      void
    >({
      query: () => "/event-participants/absence-permission-categories",
      transformResponse: (response: { data: AttendancePermissionCategory[] }) =>
        response.data,
      providesTags: ["AttendancePermissionCategory"],
    }),

    grantParticipantAbsencePermission: builder.mutation<
      EventParticipant,
      {
        participantId: string;
        category_id: string;
        description: string;
      }
    >({
      query: ({ participantId, ...body }) => ({
        url: `/event-participants/${participantId}/absence-permission`,
        method: "PUT",
        body,
      }),
      transformResponse: (response: { data: EventParticipant }) => response.data,
      invalidatesTags: ["Participants"],
    }),
  }),
});

export const {
  useGetAbsencePermissionCategoriesQuery,
  useGrantParticipantAbsencePermissionMutation,
} = absencePermissionApi;
