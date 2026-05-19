"use client";

import { useCallback, useMemo, useState } from "react";
import { ColumnDef } from "@tanstack/react-table";
import { Plus, Edit, Trash, UserPlus, Eye } from "lucide-react";
import { toast } from "sonner";
import { DataTable } from "@/features/template/component/tableList/DataTable";
import { TableLayout } from "@/features/template/component/tableList/TableLayout";
import type { FilterField, ActionButton } from "@/types/tableLayout";
import {
  useGetDepartmentsQuery,
  useDeleteDepartmentMutation,
} from "@/redux/api/departmentApi";
import type { Department } from "@/redux/types/department";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatStatus } from "@/utils/statusFormatter";
import { usePaginatedTable } from "@/hooks/usePaginatedTable";
import { LIST_ALL_PARAMS } from "@/redux/utils/paginatedResponse";
import { PermissionGuard } from "@/utils/PermissionGuard";
import { useRouter } from "@/i18n/navigation";
import DepartmentHierarchy from "./DepartmentHierarchy";
import {
  CreateDepartmentModal,
  type DepartmentModalMode,
} from "./modals/CreateDepartmentModal";
import { AssignUsersToDepartmentModal } from "./modals/AssignUsersToDepartmentModal";

type DepartmentModalState =
  | { open: false }
  | { open: true; mode: DepartmentModalMode; departmentId?: string; parentId?: string };

interface DepartmentManagementProps {
  structureId: string;
  sideActions?: ActionButton[];
}

export default function DepartmentManagement({
  structureId,
  sideActions = [],
}: DepartmentManagementProps) {
  const router = useRouter();
  const [toggleHierarchyView, setToggleHierarchyView] = useState(false);
  const [statusFilter, setStatusFilter] = useState("");
  const [modal, setModal] = useState<DepartmentModalState>({ open: false });
  const [assignDepartmentId, setAssignDepartmentId] = useState<string | null>(
    null
  );

  const { searchQuery, pageIndex, pageSize, handlePagination, queryParams } =
    usePaginatedTable([statusFilter, structureId, String(toggleHierarchyView)]);

  const isActiveParam =
    statusFilter === "active"
      ? true
      : statusFilter === "inactive"
        ? false
        : undefined;

  const listQuery = toggleHierarchyView
    ? {
        ...LIST_ALL_PARAMS,
        structure_id: structureId,
        search: searchQuery || undefined,
        is_active: isActiveParam,
      }
    : {
        ...queryParams,
        structure_id: structureId,
        is_active: isActiveParam,
      };

  const { data: departmentsResponse, isLoading } = useGetDepartmentsQuery(
    listQuery,
    { skip: !structureId }
  );

  const [deleteDepartment] = useDeleteDepartmentMutation();

  const departments = departmentsResponse?.data ?? [];
  const totalPages = departmentsResponse?.meta?.totalPages ?? 1;
  const totalCount = departmentsResponse?.meta?.total ?? 0;

  const assignDepartment = useMemo(
    () =>
      assignDepartmentId
        ? departments.find((d) => d.department_id === assignDepartmentId) ?? null
        : null,
    [assignDepartmentId, departments]
  );

  const closeModal = useCallback(() => {
    setModal({ open: false });
  }, []);

  const openCreateModal = useCallback(() => {
    setModal({ open: true, mode: "create" });
  }, []);

  const openEditModal = useCallback((departmentId: string) => {
    setModal({ open: true, mode: "edit", departmentId });
  }, []);

  const openAddChildModal = useCallback((parentId: string) => {
    setModal({ open: true, mode: "addChild", parentId });
  }, []);

  const handleDelete = useCallback(
    async (id: string) => {
      if (!confirm("Deactivate this department?")) return;
      try {
        await deleteDepartment(id).unwrap();
        toast.success("Department deactivated");
      } catch {
        toast.error("Failed to deactivate department");
      }
    },
    [deleteDepartment]
  );

  const columns: ColumnDef<Department>[] = useMemo(
    () => [
      {
        accessorKey: "name",
        header: "Department",
        cell: ({ row }) => (
          <span className="font-medium text-primary">
            {row.getValue("name")}
          </span>
        ),
      },
      {
        accessorKey: "level",
        header: "Level",
        cell: ({ row }) => <span>Level {row.getValue("level")}</span>,
      },
      {
        id: "parent",
        header: "Parent",
        cell: ({ row }) => (
          <span className="italic text-muted-foreground">
            {row.original.parent?.name || "—"}
          </span>
        ),
      },
      {
        id: "users",
        header: "Users",
        cell: ({ row }) => <span>{row.original.users?.length ?? 0}</span>,
      },
      {
        accessorKey: "is_active",
        header: "Status",
        cell: ({ row }) => {
          const active = row.getValue("is_active") as boolean;
          return (
            <Badge
              className="text-white"
              variant={active ? "default" : "secondary"}
            >
              {formatStatus(active ? "Active" : "Inactive")}
            </Badge>
          );
        },
      },
      {
        id: "actions",
        header: "Actions",
        cell: ({ row }) => {
          const dept = row.original;
          return (
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon"
                title="View details"
                onClick={(e) => {
                  e.stopPropagation();
                  router.push(
                    `/structures/${structureId}/departments/${dept.department_id}`
                  );
                }}
              >
                <Eye className="h-4 w-4" />
              </Button>
              <PermissionGuard requireAll={["DEPARTMENTS:ASSIGN_USERS"]}>
                <Button
                  variant="ghost"
                  size="icon"
                  title="Assign users"
                  onClick={(e) => {
                    e.stopPropagation();
                    setAssignDepartmentId(dept.department_id);
                  }}
                >
                  <UserPlus className="h-4 w-4" />
                </Button>
              </PermissionGuard>
              <PermissionGuard requireAll={["DEPARTMENTS:UPDATE"]}>
                <Button
                  variant="ghost"
                  size="icon"
                  title="Edit"
                  onClick={(e) => {
                    e.stopPropagation();
                    openEditModal(dept.department_id);
                  }}
                >
                  <Edit className="h-4 w-4" />
                </Button>
              </PermissionGuard>
              <PermissionGuard requireAll={["DEPARTMENTS:CREATE"]}>
                <Button
                  variant="ghost"
                  size="icon"
                  title="Add child"
                  onClick={(e) => {
                    e.stopPropagation();
                    openAddChildModal(dept.department_id);
                  }}
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </PermissionGuard>
              <PermissionGuard requireAll={["DEPARTMENTS:DELETE"]}>
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-red-500"
                  title="Deactivate"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDelete(dept.department_id);
                  }}
                >
                  <Trash className="h-4 w-4" />
                </Button>
              </PermissionGuard>
            </div>
          );
        },
      },
    ],
    [handleDelete, openAddChildModal, openEditModal, router, structureId]
  );

  const filters: FilterField[] = [
    {
      key: "status",
      label: "Status",
      type: "multiselect",
      placeholder: "Status",
      value: statusFilter,
      onChange: setStatusFilter,
      options: [
        { label: "Active", value: "active" },
        { label: "Inactive", value: "inactive" },
      ],
    },
  ];

  const actions: ActionButton[] = [
    {
      label: "Add department",
      icon: <Plus className="h-4 w-4" />,
      variant: "default",
      permissions: ["DEPARTMENTS:CREATE"],
      onClick: openCreateModal,
    },
  ];

  const modalKey = modal.open
    ? `${modal.mode}-${modal.departmentId ?? ""}-${modal.parentId ?? ""}`
    : "closed";

  return (
    <>
      <TableLayout
        title="Departments"
        description={
          isLoading
            ? "Loading departments…"
            : `${totalCount} department${totalCount === 1 ? "" : "s"} in this structure`
        }
        actions={actions}
        filters={filters}
        filterColumnsPerRow={1}
        sideActions={sideActions}
        showToggleHierarchyNode
        toggleHierarchyNode={toggleHierarchyView}
        setToggleHierarchyNode={setToggleHierarchyView}
      >
        {!toggleHierarchyView ? (
          <DataTable
            columns={columns}
            data={departments}
            totalPageCount={Math.max(1, totalPages)}
            handlePagination={handlePagination}
            tablePageSize={pageSize}
            currentIndex={pageIndex}
          />
        ) : (
          <DepartmentHierarchy
            structureId={structureId}
            data={departments}
            isLoading={isLoading}
          />
        )}
      </TableLayout>

      {modal.open && (
        <CreateDepartmentModal
          key={modalKey}
          isOpen
          onClose={closeModal}
          structureId={structureId}
          mode={modal.mode}
          departmentId={modal.departmentId}
          parentId={modal.parentId}
        />
      )}

      <AssignUsersToDepartmentModal
        isOpen={!!assignDepartmentId}
        onClose={() => setAssignDepartmentId(null)}
        department={assignDepartment}
        structureId={structureId}
      />
    </>
  );
}
