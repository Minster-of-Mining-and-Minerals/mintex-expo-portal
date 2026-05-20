import { IssueDashboard } from "@/features/issue-management/IssueDashboard";

export default function IssuesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-8 p-6">
      <IssueDashboard />
      {children}
    </div>
  );
}
