import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import type { BaseQueryFn, FetchArgs, FetchBaseQueryError } from "@reduxjs/toolkit/query";
import {
  handleStartupAuthFailure,
  isStartupAuthEndpoint,
  isStartupAuthFailure,
} from "@/utils/startupAuthFailure";
import { PUBLIC_API_ENDPOINTS, isPublicPathname } from "@/lib/publicRoutes";

const isUsableToken = (t: string | null | undefined): t is string =>
  !!t && t !== "undefined" && t !== "null";

/**
 * The stored token, or, on a private page where it is missing, the token from the
 * login session (written back to storage). It goes missing when a public page is
 * opened in another tab: public pages clear `authToken`, and storage is shared by all tabs.
 */
async function resolveAuthToken(): Promise<string | null> {
  const stored = localStorage.getItem("authToken");
  if (isUsableToken(stored)) return stored;
  if (isPublicPathname(window.location.pathname)) return null;
  try {
    const { getSession } = await import("next-auth/react");
    const token = (await getSession())?.accessToken;
    if (isUsableToken(token)) {
      localStorage.setItem("authToken", token);
      return token;
    }
  } catch {
    // No session: the request goes without a token and the server answers 401 as before.
  }
  return null;
}

const baseQuery = fetchBaseQuery({
  baseUrl: `${process.env.NEXT_PUBLIC_BASE_URL}`,
  prepareHeaders: async (headers, { endpoint }) => {
    const isPublicEndpoint =
      typeof endpoint === "string" && PUBLIC_API_ENDPOINTS.has(endpoint);

    // Public invitation / tracking APIs must work without a logged-in session.
    if (!isPublicEndpoint && typeof window !== "undefined") {
      const token = await resolveAuthToken();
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
    "ContactMessages",
    "NewsletterSubscribers",
    "PublicSponsors",
    "NewsAnnouncements",
    "PastEditions",
    "Faqs",
  ],
  endpoints: () => ({}),
});
