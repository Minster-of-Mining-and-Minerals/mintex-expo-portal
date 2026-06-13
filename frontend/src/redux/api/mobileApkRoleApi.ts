import { baseApi } from "../baseApi";
import type { PaginatedResponse, PaginationParams, PaginatedMeta } from "../types/pagination";
import type { User } from "../types/user";
import type { MobileApkRole, MobileApkRoleCode } from "../types/mobileApkRole";
import { transformPaginated } from "../utils/paginatedResponse";

export const mobileApkRoleApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getMobileApkRoles: builder.query<MobileApkRole[], void>({
      query: () => "/mobile-apk-roles",
      transformResponse: (response: { data: MobileApkRole[] }) => response.data,
      providesTags: ["MobileApkRole"],
    }),

    getMobileApkRoleByCode: builder.query<MobileApkRole, MobileApkRoleCode>({
      query: (code) => `/mobile-apk-roles/${code}`,
      transformResponse: (response: { data: MobileApkRole }) => response.data,
      providesTags: (_r, _e, code) => [{ type: "MobileApkRole", id: code }],
    }),

    updateMobileApkRolePermissions: builder.mutation<
      MobileApkRole,
      { code: MobileApkRoleCode; permission_ids: string[] }
    >({
      query: ({ code, permission_ids }) => ({
        url: `/mobile-apk-roles/${code}/permissions`,
        method: "PUT",
        body: { permission_ids },
      }),
      transformResponse: (response: { data: MobileApkRole }) => response.data,
      invalidatesTags: (_r, _e, { code }) => [
        { type: "MobileApkRole", id: code },
        "MobileApkRole",
      ],
    }),

    getMobileApkRoleUsers: builder.query<
      PaginatedResponse<User>,
      ({
        apk_role?: MobileApkRoleCode | "unassigned";
        is_active?: boolean;
      } & PaginationParams) | void
    >({
      query: (params) => ({
        url: "/mobile-apk-roles/users",
        params: params || {},
      }),
      transformResponse: (response: unknown): PaginatedResponse<User> =>
        transformPaginated<User>(
          response as { data?: User[]; meta?: PaginatedMeta | unknown },
        ),
      providesTags: ["MobileApkRole", "User"],
    }),

    addUsersToMobileApkRole: builder.mutation<
      MobileApkRole,
      { code: MobileApkRoleCode; user_ids: string[] }
    >({
      query: ({ code, user_ids }) => ({
        url: `/mobile-apk-roles/${code}/users`,
        method: "POST",
        body: { user_ids },
      }),
      transformResponse: (response: { data: MobileApkRole }) => response.data,
      invalidatesTags: (_r, _e, { code }) => [
        { type: "MobileApkRole", id: code },
        "MobileApkRole",
        "User",
      ],
    }),

    removeUserFromMobileApkRole: builder.mutation<
      MobileApkRole,
      { code: MobileApkRoleCode; userId: string }
    >({
      query: ({ code, userId }) => ({
        url: `/mobile-apk-roles/${code}/users/${userId}`,
        method: "DELETE",
      }),
      transformResponse: (response: { data: MobileApkRole }) => response.data,
      invalidatesTags: (_r, _e, { code }) => [
        { type: "MobileApkRole", id: code },
        "MobileApkRole",
        "User",
      ],
    }),

    assignMobileApkRole: builder.mutation<
      User,
      { userId: string; apk_role: MobileApkRoleCode }
    >({
      query: ({ userId, apk_role }) => ({
        url: `/mobile-apk-roles/users/${userId}/apk-role`,
        method: "PUT",
        body: { apk_role },
      }),
      transformResponse: (response: { data: User }) => response.data,
      invalidatesTags: ["MobileApkRole", "User"],
    }),

    clearMobileApkRole: builder.mutation<User, string>({
      query: (userId) => ({
        url: `/mobile-apk-roles/users/${userId}/apk-role`,
        method: "DELETE",
      }),
      transformResponse: (response: { data: User }) => response.data,
      invalidatesTags: ["MobileApkRole", "User"],
    }),
  }),
});

export const {
  useGetMobileApkRolesQuery,
  useGetMobileApkRoleByCodeQuery,
  useUpdateMobileApkRolePermissionsMutation,
  useGetMobileApkRoleUsersQuery,
  useAddUsersToMobileApkRoleMutation,
  useRemoveUserFromMobileApkRoleMutation,
  useAssignMobileApkRoleMutation,
  useClearMobileApkRoleMutation,
} = mobileApkRoleApi;
