"use client";

import { useEffect } from "react";
import { useRouter } from "@/i18n/navigation";
import { useAuth } from "@/hooks/use-auth";
import { getDefaultHomePath } from "@/lib/routeAccess";
import Loading01 from "@/features/template/component/Loading/Loading01";

/** `/admin` → the dashboard, or the profile for people without dashboard access. */
export default function AdminHome() {
  const router = useRouter();
  const { permissions, isLoaded } = useAuth();

  useEffect(() => {
    if (isLoaded) router.replace(getDefaultHomePath(permissions));
  }, [isLoaded, permissions, router]);

  return <Loading01 />;
}
