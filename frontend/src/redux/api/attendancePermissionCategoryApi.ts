import { baseApi } from "../baseApi";
import { AttendancePermissionCategory } from "../types/event";

export const attendancePermissionCategoryApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getAttendancePermissionCategories: builder.query<
      AttendancePermissionCategory[],
      { include_inactive?: boolean } | void
    >({
      query: (params) => ({
        url: "/attendance-permission-categories",
        params: params?.include_inactive
          ? { include_inactive: "true" }
          : undefined,
      }),
      transformResponse: (response: { data: AttendancePermissionCategory[] }) =>
        response.data,
      providesTags: ["AttendancePermissionCategory"],
    }),

    createAttendancePermissionCategory: builder.mutation<
      AttendancePermissionCategory,
      { name: string; description?: string; sort_order?: number }
    >({
      query: (body) => ({
        url: "/attendance-permission-categories",
        method: "POST",
        body,
      }),
      transformResponse: (response: { data: AttendancePermissionCategory }) =>
        response.data,
      invalidatesTags: ["AttendancePermissionCategory", "AbsencePermission"],
    }),

    updateAttendancePermissionCategory: builder.mutation<
      AttendancePermissionCategory,
      {
        id: string;
        name?: string;
        description?: string;
        sort_order?: number;
        is_active?: boolean;
      }
    >({
      query: ({ id, ...body }) => ({
        url: `/attendance-permission-categories/${id}`,
        method: "PUT",
        body,
      }),
      transformResponse: (response: { data: AttendancePermissionCategory }) =>
        response.data,
      invalidatesTags: ["AttendancePermissionCategory", "AbsencePermission"],
    }),

    deleteAttendancePermissionCategory: builder.mutation<
      AttendancePermissionCategory,
      string
    >({
      query: (id) => ({
        url: `/attendance-permission-categories/${id}`,
        method: "DELETE",
      }),
      transformResponse: (response: { data: AttendancePermissionCategory }) =>
        response.data,
      invalidatesTags: ["AttendancePermissionCategory", "AbsencePermission"],
    }),
  }),
});

export const {
  useGetAttendancePermissionCategoriesQuery,
  useCreateAttendancePermissionCategoryMutation,
  useUpdateAttendancePermissionCategoryMutation,
  useDeleteAttendancePermissionCategoryMutation,
} = attendancePermissionCategoryApi;
