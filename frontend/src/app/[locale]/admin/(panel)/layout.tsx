"use client";
import { useEffect } from "react";
import { usePathname, useRouter } from "@/i18n/navigation";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { Header } from "@/components/layout/header";
import { useSession } from "next-auth/react";
import { performLogout } from "@/utils/logout";
import Loading01 from "@/features/template/component/Loading/Loading01";
import { ConfirmHost } from "@/components/common/confirm-dialog";
import { useAuth } from "@/hooks/use-auth";
import { canAccessPrivateRoute } from "@/lib/routeAccess";
import { adminPath } from "@/lib/adminRoutes";
import { AdminNotFound } from "@/components/common/AdminNotFound";

export default function PrivateLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, status } = useSession();
  const { permissions, isLoaded } = useAuth();

  const isFirstLogin = session?.user?.is_first_logged_in;
  const isChangePasswordPage = pathname.includes("/change-password");

  useEffect(() => {
    // Session expired: sign in again, then come back to this page
    if (status === "unauthenticated") {
      performLogout(`${adminPath("/login")}?callbackUrl=${encodeURIComponent(pathname)}`);
    }
  }, [status, pathname]);

  useEffect(() => {
    if (status === "authenticated" && isFirstLogin && !isChangePasswordPage) {
      router.push(adminPath("/change-password"));
    }
  }, [status, isFirstLogin, isChangePasswordPage, router]);

  if (status === "loading" || status === "unauthenticated") {
    return <Loading01 />;
  }

  // If first login and not on change password page, show loading while redirecting
  if (isFirstLogin && !isChangePasswordPage) {
    return <Loading01 />;
  }

  // Wait for permission keys before rendering private pages (enforces URL access)
  if (status === "authenticated" && !isFirstLogin && !isLoaded) {
    return <Loading01 />;
  }

  // No permission for this page: shown as "Page not found" (doesn't reveal which pages exist)
  const denied = status === "authenticated" && isLoaded && !isFirstLogin && !canAccessPrivateRoute(pathname, permissions);

  const showSidebar =
    !isFirstLogin && isLoaded && permissions.length > 0;

  return (
    <SidebarProvider>
      {showSidebar && <AppSidebar />}
      <SidebarInset className="min-h-screen min-w-0 bg-background text-foreground">
        <Header showSidebarTrigger={showSidebar} />
        <div className="flex-1 p-3 sm:p-6">{denied ? <AdminNotFound /> : children}</div>
      </SidebarInset>
      <ConfirmHost />
    </SidebarProvider>
  );
}
