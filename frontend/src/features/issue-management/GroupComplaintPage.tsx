"use client";

import { useMemo, useState } from "react";
import { ColumnDef } from "@tanstack/react-table";
import { CircleAlert, Eye, Plus, Users } from "lucide-react";
import type { ActionButton } from "@/types/tableLayout";
import { DataTable } from "@/features/template/component/tableList/DataTable";
import { TableLayout } from "@/features/template/component/tableList/TableLayout";
import type { FilterField } from "@/types/tableLayout";
import {
  useGetGroupComplaintHandlersQuery,
  useGetGroupComplaintsQuery,
} from "@/redux/api/groupComplaintApi";
import { useGetPrioritiesQuery } from "@/redux/api/issuePriorityApi";
import type { GroupComplaintHandler, Issue, IssueStatus } from "@/redux/types/issue";
import { IssueStatusBadge } from "./components/IssueStatusBadge";
import { PriorityBadge } from "./components/PriorityBadge";
import { useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { usePaginatedTable } from "@/hooks/usePaginatedTable";

const FILTER_ALL = "__all__";

type GroupTab = "members" | "complaints";

const GROUP_STATUS_OPTIONS: { value: IssueStatus; label: string }[] = [
  { value: "OPEN", label: "Open" },
  { value: "IN_PROGRESS", label: "In progress" },
  { value: "RESOLVED", label: "Resolved" },
  { value: "CLOSED", label: "Closed" },
];

export function GroupComplaintPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<GroupTab>("members");

  const [statusFilter, setStatusFilter] = useState(FILTER_ALL);
  const [priorityFilter, setPriorityFilter] = useState(FILTER_ALL);
  const [raisedByFilter, setRaisedByFilter] = useState(FILTER_ALL);

  const filterResetKey = `${statusFilter}|${priorityFilter}|${raisedByFilter}`;
  const { pageIndex, pageSize, handlePagination, searchQuery } = usePaginatedTable([
    activeTab,
    filterResetKey,
  ]);

  const { data: priorities = [] } = useGetPrioritiesQuery({ is_active: true });

  const { data: handlersResponse, isLoading: handlersLoading } =
    useGetGroupComplaintHandlersQuery(
      {
        page: pageIndex + 1,
        limit: pageSize,
        search: searchQuery || undefined,
      },
      { skip: activeTab !== "members" }
    );

  const { data: complaintsResponse, isLoading: complaintsLoading } =
    useGetGroupComplaintsQuery(
      {
        page: pageIndex + 1,
        limit: pageSize,
        search: searchQuery || undefined,
        status:
          statusFilter !== FILTER_ALL ? (statusFilter as IssueStatus) : undefined,
        priority_id: priorityFilter !== FILTER_ALL ? priorityFilter : undefined,
        raised_by_user_id:
          raisedByFilter !== FILTER_ALL ? raisedByFilter : undefined,
      },
      { skip: activeTab !== "complaints" }
    );

  const handlers = handlersResponse?.data ?? [];
  const handlerTotalPages = handlersResponse?.meta?.totalPages ?? 1;

  const complaints = complaintsResponse?.data ?? [];
  const complaintTotalPages = complaintsResponse?.meta?.totalPages ?? 1;

  const raisedByOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const h of handlers) {
      map.set(h.user_id, h.full_name);
    }
    return Array.from(map.entries()).map(([value, label]) => ({ value, label }));
  }, [handlers]);

  const sideActions: ActionButton[] = [
    {
      label: "Group Members",
      icon: <Users className="h-4 w-4" />,
      variant: activeTab === "members" ? "default" : "outline",
      onClick: () => setActiveTab("members"),
    },
    {
      label: "Complaints",
      icon: <CircleAlert className="h-4 w-4" />,
      variant: activeTab === "complaints" ? "default" : "outline",
      onClick: () => setActiveTab("complaints"),
    },
  ];

  const raiseComplaintAction: ActionButton = {
    label: "Raise group complaint",
    icon: <Plus className="h-4 w-4" />,
    variant: "default",
    onClick: () => router.push("/complaints/group/create"),
    permissions: ["GROUP_COMPLAINT:CREATE", "GROUP_COMPLAINT:ACCESS"],
  };

  const handlerColumns: ColumnDef<GroupComplaintHandler>[] = [
    {
      accessorKey: "full_name",
      header: "Full name",
      cell: ({ row }) => (
        <span className="font-medium">{row.original.full_name}</span>
      ),
    },
    {
      accessorKey: "user_id",
      header: "User ID",
      cell: ({ row }) => (
        <span className="font-mono text-xs text-muted-foreground">
          {row.original.user_id}
        </span>
      ),
    },
    {
      id: "sector",
      header: "Sector",
      cell: ({ row }) => row.original.sector?.name ?? "—",
    },
    {
      id: "department",
      header: "Department",
      cell: ({ row }) => row.original.department?.name ?? "—",
    },
    {
      id: "roles",
      header: "Role",
      cell: ({ row }) =>
        row.original.roles?.length ? row.original.roles.join(", ") : "—",
    },
    {
      accessorKey: "is_active",
      header: "Status",
      cell: ({ row }) => (
        <Badge variant={row.original.is_active ? "default" : "secondary"}>
          {row.original.is_active ? "Active" : "Inactive"}
        </Badge>
      ),
    },
  ];

  const complaintColumns: ColumnDef<Issue>[] = [
    {
      id: "ticket",
      header: "Ticket",
      cell: ({ row }) => (
        <span className="font-mono text-sm">
          {row.original.ticket_number || row.original.title}
        </span>
      ),
    },
    {
      accessorKey: "customer_full_name",
      header: "Customer",
    },
    {
      id: "category",
      header: "Category",
      cell: ({ row }) => row.original.category?.name ?? "—",
    },
    {
      id: "priority",
      header: "Priority",
      cell: ({ row }) => <PriorityBadge priority={row.original.priority} />,
    },
    {
      id: "status",
      header: "Status",
      cell: ({ row }) => <IssueStatusBadge status={row.original.status} />,
    },
    {
      id: "raisedBy",
      header: "Raised by",
      cell: ({ row }) =>
        row.original.submitted_by_full_name ||
        row.original.raisedBy?.full_name ||
        "—",
    },
    {
      id: "created",
      header: "Submitted",
      cell: ({ row }) =>
        new Date(row.original.submitted_at || row.original.created_at).toLocaleString(),
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => (
        <Button
          variant="ghost"
          size="icon"
          onClick={() => router.push(`/complaints/group/${row.original.issue_id}`)}
        >
          <Eye className="h-4 w-4" />
        </Button>
      ),
    },
  ];

  const complaintFilters: FilterField[] = [
    {
      key: "status",
      label: "Status",
      type: "select",
      value: statusFilter,
      onChange: (v: string) => setStatusFilter(v),
      options: [
        { label: "All statuses", value: FILTER_ALL },
        ...GROUP_STATUS_OPTIONS.map((o) => ({ label: o.label, value: o.value })),
      ],
    },
    {
      key: "priority",
      label: "Priority",
      type: "select",
      value: priorityFilter,
      onChange: (v: string) => setPriorityFilter(v),
      options: [
        { label: "All priorities", value: FILTER_ALL },
        ...priorities.map((p) => ({
          label: p.name,
          value: p.priority_id,
        })),
      ],
    },
    {
      key: "raised_by",
      label: "Raised by",
      type: "select",
      value: raisedByFilter,
      onChange: (v: string) => setRaisedByFilter(v),
      options: [
        { label: "All reporters", value: FILTER_ALL },
        ...raisedByOptions,
      ],
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Group complaints</h1>
        <p className="text-muted-foreground mt-1 text-sm max-w-3xl">
          Isolated complaint queue for users with group complaint access. These
          complaints do not appear in the main complaint lists or dashboard.
        </p>
      </div>

      {activeTab === "members" && (
        <TableLayout
          title="Group Members"
          description={
            handlersLoading
              ? "Loading…"
              : `${handlersResponse?.meta?.total ?? 0} member(s) with group complaint access`
          }
          sideActions={sideActions}
        >
          <DataTable
            columns={handlerColumns}
            data={handlers}
            totalPageCount={Math.max(1, handlerTotalPages)}
            handlePagination={handlePagination}
            tablePageSize={pageSize}
            currentIndex={pageIndex}
          />
        </TableLayout>
      )}

      {activeTab === "complaints" && (
        <TableLayout
          title="Complaints"
          description={
            complaintsLoading
              ? "Loading…"
              : `${complaintsResponse?.meta?.total ?? 0} complaint(s)`
          }
          filters={complaintFilters}
          filterColumnsPerRow={3}
          sideActions={sideActions}
          actions={[raiseComplaintAction]}
        >
          <DataTable
            columns={complaintColumns}
            data={complaints}
            totalPageCount={Math.max(1, complaintTotalPages)}
            handlePagination={handlePagination}
            tablePageSize={pageSize}
            currentIndex={pageIndex}
          />
        </TableLayout>
      )}
    </div>
  );
}
