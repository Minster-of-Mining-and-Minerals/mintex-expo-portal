import { Suspense } from "react";
import ComplaintTrackPage from "@/features/issue-management/ComplaintTrackPage";

export default function TrackComplaintPage() {
  return (
    <Suspense fallback={<div className="min-h-screen pt-28 px-6 text-slate-600">Loading…</div>}>
      <ComplaintTrackPage />
    </Suspense>
  );
}
