import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import type { BaseQueryFn, FetchArgs, FetchBaseQueryError } from "@reduxjs/toolkit/query";
import {
  handleStartupAuthFailure,
  isStartupAuthEndpoint,
  isStartupAuthFailure,
} from "@/utils/startupAuthFailure";
import { PUBLIC_API_ENDPOINTS } from "@/lib/publicRoutes";

const baseQuery = fetchBaseQuery({
  baseUrl: `${process.env.NEXT_PUBLIC_BASE_URL}`,
  prepareHeaders: (headers, { endpoint }) => {
    const isPublicEndpoint =
      typeof endpoint === "string" && PUBLIC_API_ENDPOINTS.has(endpoint);

    // Public invitation / tracking APIs must work without a logged-in session.
    if (!isPublicEndpoint && typeof window !== "undefined") {
      const token = localStorage.getItem("authToken");
      if (token && token !== "undefined" && token !== "null") {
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

    "Schedules",
    "Participants",
    "CheckInLogs",
    "Branding",
    "NotificationSettings",
    "NotificationLogs",
    "PortalSettings",
    "Dashboard",

    "Notification",
    "MobileApkRole",
    "RegistrationForms",
    "RegistrationCards",
    "RegistrationSubmissions",
    "SponsorshipLevels",
    "SponsorshipApplications",
    "EventEditions",
    "EventPrograms",
    "ProgramCategories",
    "Speakers",
    "ExhibitionAreas",
    "ExhibitionSlots",
    "CompanyShowcases",
    "EventAttendance",
    "B2BMeetings",
    "Notifications",
  ],
  endpoints: () => ({}),
});
