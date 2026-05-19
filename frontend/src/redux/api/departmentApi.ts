import { baseApi } from "../baseApi";
import type {
  Department,
  CreateDepartmentPayload,
  UpdateDepartmentPayload,
  AssignUsersToDepartmentPayload,
  RemoveUserFromDepartmentPayload,
} from "../types/department";
import type { PaginatedResponse, PaginationParams } from "../types/pagination";
import { transformPaginated } from "../utils/paginatedResponse";

export const departmentApi = baseApi.injectEndpoints({
  overrideExisting: true,
  endpoints: (builder) => ({
    getDepartments: builder.query<
      PaginatedResponse<Department>,
      {
        structure_id?: string;
        parent_id?: string;
        is_active?: boolean;
        search?: string;
      } & PaginationParams
    >({
      query: (params) => ({
        url: "/departments",
        params,
      }),
      transformResponse: (response: { data: Department[]; meta?: unknown }) =>
        transformPaginated<Department>(response),
      providesTags: (_r, _e, arg) => [
        {
          type: "Department",
          id: arg?.structure_id ? `LIST-${arg.structure_id}` : "LIST-ALL",
        },
        "Department",
      ],
    }),

    getDepartmentById: builder.query<Department, string>({
      query: (id) => `/departments/${id}`,
      transformResponse: (response: { data: Department }) => response.data,
      providesTags: (_r, _e, id) => [{ type: "Department", id }],
    }),

    createDepartment: builder.mutation<Department, CreateDepartmentPayload>({
      query: (body) => ({
        url: "/departments",
        method: "POST",
        body,
      }),
      transformResponse: (response: { data: Department }) => response.data,
      invalidatesTags: ["Department"],
    }),

    updateDepartment: builder.mutation<
      Department,
      { id: string; data: UpdateDepartmentPayload }
    >({
      query: ({ id, data }) => ({
        url: `/departments/${id}`,
        method: "PUT",
        body: data,
      }),
      transformResponse: (response: { data: Department }) => response.data,
      invalidatesTags: (_r, _e, { id }) => [
        { type: "Department", id },
        "Department",
      ],
    }),

    deleteDepartment: builder.mutation<{ message: string }, string>({
      query: (id) => ({
        url: `/departments/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Department"],
    }),

    assignUsersToDepartment: builder.mutation<
      { message: string },
      AssignUsersToDepartmentPayload
    >({
      query: (body) => ({
        url: "/departments/users/assign",
        method: "POST",
        body,
      }),
      invalidatesTags: ["Department", "User"],
    }),

    removeUserFromDepartment: builder.mutation<
      { message: string },
      RemoveUserFromDepartmentPayload
    >({
      query: (body) => ({
        url: "/departments/users/remove",
        method: "POST",
        body,
      }),
      invalidatesTags: ["Department", "User"],
    }),
  }),
});

export const {
  useGetDepartmentsQuery,
  useGetDepartmentByIdQuery,
  useCreateDepartmentMutation,
  useUpdateDepartmentMutation,
  useDeleteDepartmentMutation,
  useAssignUsersToDepartmentMutation,
  useRemoveUserFromDepartmentMutation,
} = departmentApi;
