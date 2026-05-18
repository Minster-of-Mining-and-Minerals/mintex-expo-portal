import { baseApi } from "../baseApi";
import { AttendancePermissionCategory } from "../types/event";
import type { PaginatedResponse, PaginationParams } from "../types/pagination";
import { transformPaginated } from "../utils/paginatedResponse";

export const attendancePermissionCategoryApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getAttendancePermissionCategories: builder.query<
      PaginatedResponse<AttendancePermissionCategory>,
      {
        include_inactive?: boolean;
        is_active?: boolean;
      } & PaginationParams
    >({
      query: (params) => ({
        url: "/attendance-permission-categories",
        params: {
          ...params,
          include_inactive: params.include_inactive ? "true" : undefined,
          is_active:
            params.is_active === true
              ? "true"
              : params.is_active === false
                ? "false"
                : undefined,
        },
      }),
      transformResponse: (
        response: { data?: AttendancePermissionCategory[]; meta?: PaginatedResponse<AttendancePermissionCategory>["meta"] }
      ): PaginatedResponse<AttendancePermissionCategory> =>
        transformPaginated<AttendancePermissionCategory>(response),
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
