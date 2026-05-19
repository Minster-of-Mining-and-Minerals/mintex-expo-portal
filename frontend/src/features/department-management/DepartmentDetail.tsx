"use client";

import { useState } from "react";
import { Network, Edit, GitForkIcon } from "lucide-react";
import { useGetDepartmentByIdQuery } from "@/redux/api/departmentApi";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatStatus } from "@/utils/statusFormatter";
import { PermissionGuard } from "@/utils/PermissionGuard";
import { Link, useRouter } from "@/i18n/navigation";
import DepartmentUsersList from "./DepartmentUsersList";
import { CreateDepartmentModal } from "./modals/CreateDepartmentModal";
import { AssignUsersToDepartmentModal } from "./modals/AssignUsersToDepartmentModal";

interface DepartmentDetailProps {
  structureId: string;
  departmentId: string;
}

export default function DepartmentDetail({
  structureId,
  departmentId,
}: DepartmentDetailProps) {
  const router = useRouter();
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isAssignOpen, setIsAssignOpen] = useState(false);

  const {
    data: department,
    isLoading,
    isError,
  } = useGetDepartmentByIdQuery(departmentId, { skip: !departmentId });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-32 w-full rounded-lg" />
        <Skeleton className="h-[300px] w-full rounded-lg" />
      </div>
    );
  }

  if (isError || !department) {
    return (
      <div className="py-12 text-center">
        <h2 className="text-2xl font-bold text-red-600">Error</h2>
        <p className="text-muted-foreground">Failed to load department details.</p>
        <Button
          variant="link"
          onClick={() => router.push(`/structures/${structureId}`)}
        >
          Back to structure
        </Button>
      </div>
    );
  }

  const users = department.users ?? [];

  return (
    <div className="space-y-6">
      <div className="rounded-lg border bg-white p-6 shadow-sm">
        <nav className="mb-4 flex flex-wrap items-center gap-1 text-sm text-muted-foreground">
          <Link href="/structures" className="hover:text-primary">
            Structures
          </Link>
          <span>/</span>
          <Link
            href={`/structures/${structureId}`}
            className="hover:text-primary"
          >
            {department.structure?.name ?? "Structure"}
          </Link>
          {department.parent && (
            <>
              <span>/</span>
              <Link
                href={`/structures/${structureId}/departments/${department.parent_id}`}
                className="hover:text-primary"
              >
                {department.parent.name}
              </Link>
            </>
          )}
          <span>/</span>
          <span className="font-medium text-foreground">{department.name}</span>
        </nav>

        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div className="flex items-start gap-4">
            <div className="rounded-xl bg-golden-soft/20 p-3">
              <Network className="h-8 w-8 text-golden-dark" />
            </div>
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="text-2xl font-bold text-gray-900">
                  {department.name}
                </h1>
                <Badge
                  variant={department.is_active ? "default" : "secondary"}
                >
                  {formatStatus(department.is_active ? "Active" : "Inactive")}
                </Badge>
              </div>
              <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Level {department.level} • Department
              </p>
              {department.parent ? (
                <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                  <GitForkIcon className="h-4 w-4 rotate-180" />
                  <span>
                    Parent:{" "}
                    <Link
                      href={`/structures/${structureId}/departments/${department.parent_id}`}
                      className="font-medium text-primary hover:underline"
                    >
                      {department.parent.name}
                    </Link>
                  </span>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Root department (no parent)
                </p>
              )}
              {department.children && department.children.length > 0 && (
                <p className="text-sm text-muted-foreground">
                  {department.children.length} direct child department
                  {department.children.length === 1 ? "" : "s"}
                </p>
              )}
            </div>
          </div>

          <PermissionGuard requireAll={["DEPARTMENTS:UPDATE"]}>
            <Button variant="outline" onClick={() => setIsEditOpen(true)}>
              <Edit className="mr-2 h-4 w-4" />
              Edit department
            </Button>
          </PermissionGuard>
        </div>
      </div>

      <DepartmentUsersList
        users={users}
        onAssignClick={() => setIsAssignOpen(true)}
      />

      {isEditOpen && (
        <CreateDepartmentModal
          key={`edit-${departmentId}`}
          isOpen
          onClose={() => setIsEditOpen(false)}
          structureId={structureId}
          mode="edit"
          departmentId={departmentId}
        />
      )}

      <AssignUsersToDepartmentModal
        isOpen={isAssignOpen}
        onClose={() => setIsAssignOpen(false)}
        department={department}
        structureId={structureId}
      />
    </div>
  );
}
