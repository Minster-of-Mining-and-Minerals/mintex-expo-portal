import { SearchX } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { ADMIN_HOME } from "@/lib/adminRoutes";
import { PageNotFoundCrumb } from "./PageNotFoundCrumb";

/**
 * 404 inside the admin layout: unknown admin addresses, and pages the signed-in
 * person has no permission for (shown the same way, so it doesn't reveal which pages exist).
 */
export function AdminNotFound() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center px-4">
      <PageNotFoundCrumb />
      <div className="flex max-w-md flex-col items-center text-center">
        <span className="mb-5 flex size-14 items-center justify-center rounded-full bg-[#073A55]/10 text-[#073A55]">
          <SearchX className="size-7" aria-hidden="true" />
        </span>
        <p className="text-sm font-bold uppercase tracking-[0.14em] text-golden-deep">Error 404</p>
        <h1 className="mt-2 text-2xl font-bold text-[#052B40] sm:text-3xl">Page not found</h1>
        <p className="mt-3 text-slate-600">
          This page does not exist, or it is not available for your account. Use the menu, or go back to your start page.
        </p>
        <Button asChild className="mt-6">
          <Link href={ADMIN_HOME}>Back to start page</Link>
        </Button>
      </div>
    </div>
  );
}
