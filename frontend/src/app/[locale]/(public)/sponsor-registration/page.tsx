"use strict";
"use client";

import { useEffect } from "react";
import { useRouter } from "@/i18n/navigation";
import { useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";

export default function SponsorRegistrationPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const level = searchParams.get("level");

  useEffect(() => {
    if (level) {
      router.replace(`/register?card=sponsor-registration&level=${encodeURIComponent(level)}`);
    } else {
      // Prompt requirement: A visitor must first select a sponsorship level before proceeding to the registration form
      router.replace("/sponsor");
    }
  }, [router, level]);

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center font-sans">
      <div className="flex items-center gap-3 text-gray-700 bg-white p-6 rounded-2xl shadow-lg border border-gray-100">
        <Loader2 className="w-5 h-5 animate-spin text-golden-deep" />
        <span className="text-sm font-semibold">
          {level ? "Loading Sponsorship Registration..." : "Redirecting to Sponsorship Packages..."}
        </span>
      </div>
    </div>
  );
}
