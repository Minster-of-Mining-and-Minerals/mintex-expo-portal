"use client";

import { useEffect } from "react";
import { useSession } from "next-auth/react";
import { useDispatch, useSelector } from "react-redux";
import { setUser, setPermissions, clearUserProfile } from "@/redux/slices/authSlice";
import { useGetMeQuery, useGetMyPermissionsQuery } from "@/redux/api/authApi";
import { RootState } from "@/redux/store";
import { usePathname } from "@/i18n/navigation";
import { isPublicAppRoute } from "@/lib/publicRoutes";

/**
 * AuthInitializer
 *
 * Placed inside ReduxProvider + SessionProvider.
 * On mount (and on session change):
 *  1. Saves the accessToken from NextAuth session to localStorage
 *  2. Calls GET /api/auth/me to fetch user profile
 *  3. Calls GET /api/auth/permissions to fetch roles & permissions
 *  4. Stores the results in Redux (authSlice)
 *  5. Clears Redux + localStorage on logout
 */
export default function AuthInitializer({
  children,
}: {
  children: React.ReactNode;
}) {
  const { data: session, status } = useSession();
  const dispatch = useDispatch();
  const isLoaded = useSelector((state: RootState) => state.auth.isLoaded);
  const pathname = usePathname();
  const isPublicPage = isPublicAppRoute(pathname);

  // Public invitation pages must not bootstrap or persist private-session state.
  useEffect(() => {
    if (!isPublicPage) return;
    localStorage.removeItem("authToken");
    localStorage.removeItem("user");
  }, [isPublicPage]);

  // Step 1: When session is ready, persist the accessToken to localStorage
  useEffect(() => {
    if (isPublicPage) return;
    if (session?.accessToken) {
      localStorage.setItem("authToken", session.accessToken);
    }
  }, [session?.accessToken, isPublicPage]);

  // Step 2: Fetch user profile from /me
  const { data: meData } = useGetMeQuery(undefined, {
    skip: isPublicPage || status !== "authenticated" || !session?.accessToken,
  });

  // Step 3: Fetch roles + permissions from /permissions
  const { data: permissionsData } = useGetMyPermissionsQuery(undefined, {
    skip:
      isPublicPage ||
      status !== "authenticated" ||
      !session?.accessToken ||
      isLoaded,
  });

  // Step 4: Populate Redux when data responds
  useEffect(() => {
    if (meData?.data?.user) {
      dispatch(setUser(meData.data.user));
    }
  }, [meData, dispatch]);

  useEffect(() => {
    if (permissionsData?.data) {
      dispatch(setPermissions(permissionsData.data));
    }
  }, [permissionsData, dispatch]);

  // Step 5: Clear on logout (skip redirect side-effects on public invitation pages)
  useEffect(() => {
    if (status === "unauthenticated") {
      localStorage.removeItem("authToken");
      localStorage.removeItem("user");
      dispatch(clearUserProfile());
    }
  }, [status, dispatch]);

  return <>{children}</>;
}
