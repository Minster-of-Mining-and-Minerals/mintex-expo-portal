"use client";
import { useEffect } from "react";
import { usePathname, useRouter } from "@/i18n/navigation";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { Header } from "@/components/layout/header";
import { useSession } from "next-auth/react";
import { performLogout } from "@/utils/logout";
import Loading01 from "@/features/template/component/Loading/Loading01";
import { useAuth } from "@/hooks/use-auth";
import { canAccessPrivateRoute } from "@/lib/routeAccess";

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
    if (status === "unauthenticated") {
      performLogout();
    }
  }, [status]);

  useEffect(() => {
    if (status === "authenticated" && isFirstLogin && !isChangePasswordPage) {
      router.push("/change-password");
    }
  }, [status, isFirstLogin, isChangePasswordPage, router]);

  useEffect(() => {
    if (status !== "authenticated" || !isLoaded || isFirstLogin) return;
    if (!canAccessPrivateRoute(pathname, permissions)) {
      router.replace("/profile");
    }
  }, [status, isLoaded, isFirstLogin, pathname, permissions, router]);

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

  if (status === "authenticated" && isLoaded && !isFirstLogin && !canAccessPrivateRoute(pathname, permissions)) {
    return <Loading01 />;
  }

  // Convert "/user/new" → ["User", "New"]
  const breadcrumb = pathname
    .split("/")
    .filter(Boolean)
    .map((item) => item.charAt(0).toUpperCase() + item.slice(1));

  // If only "/dashboard" → show just "Dashboard"
  const title = breadcrumb.join(" / ") || "Profile";

  const showSidebar =
    !isFirstLogin && isLoaded && permissions.length > 0;

  return (
    <SidebarProvider>
      {showSidebar && <AppSidebar />}
      <SidebarInset>
        <Header title={title} showSidebarTrigger={showSidebar} />
        <div className="p-6">{children}</div>
      </SidebarInset>
    </SidebarProvider>
  );
}
