"use client";

import { confirmDialog } from "@/components/common/confirm-dialog";
import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { DataTable } from "@/features/template/component/tableList/DataTable";
import { TableLayout } from "@/features/template/component/tableList/TableLayout";
import { ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Download, Plus, Eye, UserCheck, UserX } from "lucide-react";

import type { FilterField, ActionButton } from "@/types/tableLayout";
import {
  useExportUsersMutation,
  useGetUsersQuery,
  useToggleUserStatusMutation,
} from "@/redux/api/userApi";
import { User } from "@/redux/types/user";
import { CreateUserModal } from "@/components/common/modals/CreateUserModal";
import { formatStatus } from "@/utils/statusFormatter";
import { UserNameCell } from "@/components/common/UserNameCell";
import { LIST_ALL_PARAMS } from "@/redux/utils/paginatedResponse";
import { useSearchParams } from "next/navigation";
import { useRouter, usePathname } from "@/i18n/navigation";
import { toast } from "sonner";
import { useAuth } from "@/hooks/use-auth";

const FILTER_ALL = "__all__";

export interface UserTableProps {
  sideActions?: ActionButton[];
}

export default function UserTable({ sideActions }: UserTableProps) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const { user: currentUser, hasPermission } = useAuth();
  const canUpdateUsers = hasPermission("USERS:UPDATE");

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

  const filterKey = `${searchQuery}|${statusFilter}`;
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
    page: pageIndex + 1,
    limit: pageSize,
    search: searchQuery || undefined,
    is_active: isActiveParam,
  });

  const users = usersResponse?.data ?? [];
  const totalPages = usersResponse?.meta?.totalPages ?? 1;
  const totalCount = usersResponse?.meta?.total ?? 0;

  const [exportUsers, { isLoading: exportLoading }] = useExportUsersMutation();
  const [toggleUserStatus, { isLoading: isTogglingStatus }] =
    useToggleUserStatusMutation();

  const handleToggleActive = useCallback(
    async (userId: string, fullName: string, activate: boolean) => {
      if (currentUser?.user_id === userId) {
        toast.error("You cannot change your own account status.");
        return;
      }

      const action = activate ? "reactivate" : "deactivate";
      if (
        !(await confirmDialog({
          title: `${activate ? "Reactivate" : "Deactivate"} ${fullName}?`,
          description: activate
            ? "They will be able to sign in again."
            : "They will not be able to sign in until you reactivate the account.",
          confirmLabel: activate ? "Reactivate" : "Deactivate",
          destructive: !activate,
        }))
      ) {
        return;
      }

      try {
        await toggleUserStatus({
          id: userId,
          data: { is_active: activate },
        }).unwrap();
        toast.success(
          `User ${activate ? "reactivated" : "deactivated"} successfully`,
        );
      } catch (error: unknown) {
        const err = error as { data?: { message?: string } };
        toast.error(err?.data?.message || `Failed to ${action} user`);
      }
    },
    [currentUser?.user_id, toggleUserStatus],
  );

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

  const columns: ColumnDef<User>[] = useMemo(
    () => [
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
            <Badge variant={isActive ? "success" : "neutral"}>
              {formatStatus(isActive ? "Active" : "Inactive")}
            </Badge>
          );
        },
      },
      {
        id: "actions",
        header: "Actions",
        cell: ({ row }) => {
          const user = row.original;
          const isActive = user.is_active;

          return (
            <div className="flex items-center gap-1">
              <Button
                onClick={() => router.push(`/admin/users/list/${user.user_id}`)}
                variant="ghost"
                size="icon"
                title="View user"
              >
                <Eye className="h-4 w-4" />
              </Button>
              {canUpdateUsers && !isActive ? (
                <Button
                  variant="ghost"
                  size="icon"
                  title="Reactivate user"
                  disabled={isTogglingStatus}
                  onClick={() =>
                    handleToggleActive(user.user_id, user.full_name, true)
                  }
                >
                  <UserCheck className="h-4 w-4 text-green-600" />
                </Button>
              ) : null}
              {canUpdateUsers && isActive ? (
                <Button
                  variant="ghost"
                  size="icon"
                  title="Deactivate user"
                  disabled={isTogglingStatus}
                  onClick={() =>
                    handleToggleActive(user.user_id, user.full_name, false)
                  }
                >
                  <UserX className="h-4 w-4 text-red-500" />
                </Button>
              ) : null}
            </div>
          );
        },
      },
    ],
    [router, canUpdateUsers, handleToggleActive, isTogglingStatus]
  );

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
        filterColumnsPerRow={2}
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
        isOpen={isModalOpen}
        onClose={() => setModalOpen(false)}
      />
    </>
  );
}
