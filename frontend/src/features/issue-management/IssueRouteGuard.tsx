"use client";

import { useEffect } from "react";
import { useRouter } from "@/i18n/navigation";
import { usePermissions } from "@/hooks/usePermissions";
import type { PermissionKey } from "@/lib/permissions";

interface IssueRouteGuardProps {
  children: React.ReactNode;
  anyPermissions?: PermissionKey[];
  allPermissions?: PermissionKey[];
  fallbackHref?: string;
}

export function IssueRouteGuard({
  children,
  anyPermissions,
  allPermissions,
  fallbackHref = "/profile",
}: IssueRouteGuardProps) {
  const router = useRouter();
  const { check, isLoading } = usePermissions();

  const allowed = check({
    anyPermissions,
    allPermissions,
  });

  useEffect(() => {
    if (!isLoading && !allowed) {
      router.replace(fallbackHref);
    }
  }, [isLoading, allowed, router, fallbackHref]);

  if (isLoading || !allowed) {
    return (
      <p className="text-sm text-muted-foreground">Checking access…</p>
    );
  }

  return <>{children}</>;
}
