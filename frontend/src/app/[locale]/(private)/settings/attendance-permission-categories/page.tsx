"use client";

import Loading01 from "@/features/template/component/Loading/Loading01";
import { AttendancePermissionCategoryTable } from "@/features/settings/AttendancePermissionCategoryTable";
import { usePermissions } from "@/hooks/usePermissions";

export default function AttendancePermissionCategoriesPage() {
  const { check, isLoading: permLoading } = usePermissions();
  const canRead = check({
    anyPermissions: ["ATTENDANCE_PERMISSION_CATEGORY:READ"],
  });

  if (permLoading) return <Loading01 />;

  if (!canRead) {
    return (
      <p className="p-6 text-sm text-gray-600">
        You do not have permission to manage attendance permission categories.
      </p>
    );
  }

  return (
    <div className="p-6">
      <AttendancePermissionCategoryTable />
    </div>
  );
}
