"use client";

import { useEffect } from "react";
import { useRouter } from "@/i18n/navigation";
import { Loader2 } from "lucide-react";

export default function SponsorRegistrationPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/register?card=sponsor-registration");
  }, [router]);

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="flex items-center gap-3 text-gray-600 bg-white p-6 rounded-2xl shadow-lg border border-gray-100">
        <Loader2 className="w-5 h-5 animate-spin text-[#b88f14]" />
        <span className="text-sm font-semibold">Redirecting to Sponsorship Registration...</span>
      </div>
    </div>
  );
}
