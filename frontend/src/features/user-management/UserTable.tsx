"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { DataTable } from "@/features/template/component/tableList/DataTable";
import { TableLayout } from "@/features/template/component/tableList/TableLayout";
import { ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Download, Plus, Eye } from "lucide-react";

import type { FilterField, ActionButton } from "@/types/tableLayout";
import { useExportUsersMutation, useGetUsersQuery } from "@/redux/api/userApi";
import { User } from "@/redux/types/user";
import { CreateUserModal } from "@/components/common/modals/CreateUserModal";
import { formatStatus } from "@/utils/statusFormatter";
import { UserNameCell } from "@/components/common/UserNameCell";
import { useSearchParams } from "next/navigation";
import { useRouter, usePathname } from "@/i18n/navigation";

export interface UserTableProps {
  sideActions?: ActionButton[];
  structure_id?: string;
}

export default function UserTable({ sideActions, structure_id }: UserTableProps) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const searchQuery = searchParams.get("search") || "";
  const pageFromUrl = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
  const limitFromUrl = Math.max(
    1,
    parseInt(searchParams.get("limit") || "10", 10)
  );

  const [pageIndex, setPageIndex] = useState(pageFromUrl - 1);
  const [pageSize, setPageSize] = useState(limitFromUrl);
  const [statusFilter, setStatusFilter] = useState("");
  const [isModalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    setPageIndex(pageFromUrl - 1);
  }, [pageFromUrl]);

  useEffect(() => {
    setPageSize(limitFromUrl);
  }, [limitFromUrl]);

  const filterKey = `${searchQuery}|${statusFilter}|${structure_id ?? ""}`;
  const prevFilterKey = useRef(filterKey);

  useEffect(() => {
    if (prevFilterKey.current === filterKey) return;
    prevFilterKey.current = filterKey;
    setPageIndex(0);
    const params = new URLSearchParams(searchParams.toString());
    params.set("page", "1");
    router.replace(`${pathname}?${params.toString()}`);
  }, [filterKey, pathname, router, searchParams]);

  const isActiveParam =
    statusFilter === "active"
      ? true
      : statusFilter === "inactive"
        ? false
        : undefined;

  const {
    data: usersResponse,
    isLoading,
    isFetching,
  } = useGetUsersQuery({
    structure_id,
    page: pageIndex + 1,
    limit: pageSize,
    search: searchQuery || undefined,
    is_active: isActiveParam,
  });

  const users = usersResponse?.data ?? [];
  const totalPages = usersResponse?.meta?.totalPages ?? 1;
  const totalCount = usersResponse?.meta?.total ?? 0;

  const [exportUsers, { isLoading: exportLoading }] = useExportUsersMutation();

  const updateUrlPagination = useCallback(
    (index: number, size: number) => {
      const params = new URLSearchParams(searchParams.toString());
      params.set("page", String(index + 1));
      params.set("limit", String(size));
      router.replace(`${pathname}?${params.toString()}`);
    },
    [pathname, router, searchParams]
  );

  const handlePagination = useCallback(
    (index: number, size: number) => {
      setPageIndex(index);
      setPageSize(size);
      updateUrlPagination(index, size);
    },
    [updateUrlPagination]
  );

  const columns: ColumnDef<User>[] = [
    {
      accessorKey: "full_name",
      header: "Full Name",
      cell: ({ row }) => (
        <UserNameCell
          fullName={row.original.full_name}
          profileImage={row.original.profile_image}
        />
      ),
    },
    {
      accessorKey: "email",
      header: "Email",
      cell: ({ row }) => <span>{row.getValue("email")}</span>,
    },
    {
      accessorKey: "phone_number",
      header: "Phone Number",
      cell: ({ row }) => (
        <div>{row.getValue("phone_number") || "—"}</div>
      ),
    },
    {
      accessorKey: "is_active",
      header: "Status",
      cell: ({ row }) => {
        const isActive = row.getValue("is_active") as boolean;
        return (
          <Badge
            className="text-white"
            status={isActive ? "active" : "inactive"}
          >
            {formatStatus(isActive ? "Active" : "Inactive")}
          </Badge>
        );
      },
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => (
        <div className="flex items-center">
          <Button
            onClick={() => router.push(`/users/list/${row.original.user_id}`)}
            variant="ghost"
            size="icon"
          >
            <Eye className="h-4 w-4" />
          </Button>
        </div>
      ),
    },
  ];

  const filters: FilterField[] = [
    {
      key: "status",
      label: "Status",
      type: "multiselect",
      placeholder: "Select status",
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
      label: "Export",
      icon: <Download className="h-4 w-4" />,
      variant: "outline",
      loading: exportLoading,
      onClick: async () => {
        try {
          const blob = await exportUsers().unwrap();
          const url = window.URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = "users.csv";
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          window.URL.revokeObjectURL(url);
        } catch (err) {
          console.error("Export failed", err);
        }
      },
    },
    {
      label: "New User",
      icon: <Plus className="h-4 w-4" />,
      variant: "default",
      onClick: () => setModalOpen(true),
    },
  ];

  return (
    <>
      <TableLayout
        title="Users"
        description={
          isLoading || isFetching
            ? "Loading users…"
            : `${totalCount} user${totalCount === 1 ? "" : "s"} total`
        }
        actions={actions}
        sideActions={sideActions}
        filters={filters}
        filterColumnsPerRow={1}
      >
        <DataTable
          columns={columns}
          data={users}
          totalPageCount={Math.max(1, totalPages)}
          handlePagination={handlePagination}
          tablePageSize={pageSize}
          currentIndex={pageIndex}
        />
      </TableLayout>
      <CreateUserModal
        structure_id={structure_id}
        isOpen={isModalOpen}
        onClose={() => setModalOpen(false)}
      />
    </>
  );
}
