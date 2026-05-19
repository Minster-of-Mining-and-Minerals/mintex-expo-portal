"use client";

import { useParams } from "next/navigation";
import DepartmentDetail from "@/features/department-management/DepartmentDetail";

export default function DepartmentDetailPage() {
  const { id: structureId, departmentId } = useParams<{
    id: string;
    departmentId: string;
  }>();

  return (
    <div className="space-y-6">
      <DepartmentDetail
        structureId={structureId}
        departmentId={departmentId}
      />
    </div>
  );
}
