"use client";

import { Link, useRouter } from "@/i18n/navigation";
import { IssueCreationForm } from "./IssueCreationForm";

export function GroupComplaintCreatePage() {
  const router = useRouter();

  return (
    <div className="p-6 space-y-6">
      <nav className="flex items-center gap-2 text-sm text-muted-foreground">
        <Link href="/complaints/group" className="hover:text-[#094C81]">
          Group complaints
        </Link>
        <span>/</span>
        <span className="font-medium text-foreground">Raise group complaint</span>
      </nav>

      <div className="w-full p-6 bg-white rounded-2xl border border-gray-200">
        <h2 className="text-xl font-bold text-[#094C81]">Raise group complaint</h2>
        <p className="text-sm text-muted-foreground mt-1">
          This complaint is visible only in the group complaint module, not in
          standard complaint queues or dashboard.
        </p>
      </div>

      <IssueCreationForm
        isGroupComplaint
        showGuidelines
        onSuccess={() => router.push("/complaints/group")}
        onCancel={() => router.push("/complaints/group")}
      />
    </div>
  );
}
