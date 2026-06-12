import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import type { BaseQueryFn, FetchArgs, FetchBaseQueryError } from "@reduxjs/toolkit/query";
import {
  handleStartupAuthFailure,
  isStartupAuthEndpoint,
  isStartupAuthFailure,
} from "@/utils/startupAuthFailure";

const baseQuery = fetchBaseQuery({
  baseUrl: `${process.env.NEXT_PUBLIC_BASE_URL}`,
  prepareHeaders: (headers) => {
    // Read token from localStorage (set during login via authApi or NextAuth flow)
    if (typeof window !== "undefined") {
      const token = localStorage.getItem("authToken");
      if (token) {
        headers.set("authorization", `Bearer ${token}`);
      }
    }
    headers.set("content-type", "application/json");
    headers.set("accept", "application/json");
    return headers;
  },
});

const baseQueryWithStartupAuthHandling: BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError
> = async (args, api, extraOptions) => {
  const result = await baseQuery(args, api, extraOptions);

  if (isStartupAuthEndpoint(args) && isStartupAuthFailure(result)) {
    void handleStartupAuthFailure(api.dispatch, () => {
      api.dispatch(baseApi.util.resetApiState());
    });
  }

  return result;
};

export const baseApi = createApi({
  reducerPath: "api",
  baseQuery: baseQueryWithStartupAuthHandling,
  tagTypes: [
    "Attachment",
    "User",
    "Roles",
    "Permissions",
    "PermissionGroups",
    "Structure",
    "Department",
    "Events",
    "SessionClosure",
    "AbsencePermission",
    "AttendancePermissionCategory",
    "Schedules",
    "Participants",
    "CheckInLogs",
    "Branding",
    "NotificationSettings",
    "NotificationLogs",
    "Dashboard",
    "Issue",
    "IssueDashboard",
    "IssuePriority",
    "IssueCategory",
    "IssueReportingGuideline",
    "GroupComplaint",
    "Notification",
    "MobileApkRole",
  ],
  endpoints: () => ({}),
});
