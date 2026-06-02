"use client";

import { useMemo, useState } from "react";
import { ColumnDef } from "@tanstack/react-table";
import { Eye, Plus } from "lucide-react";
import { DataTable } from "@/features/template/component/tableList/DataTable";
import { TableLayout } from "@/features/template/component/tableList/TableLayout";
import type { FilterField, ActionButton } from "@/types/tableLayout";
import {
  useGetIssuesQuery,
  useGetIssueDashboardStatsQuery,
} from "@/redux/api/issueApi";
import { useGetPrioritiesQuery } from "@/redux/api/issuePriorityApi";
import type { Issue, IssueStatus } from "@/redux/types/issue";
import { IssueStatusBadge } from "@/features/issue-management/components/IssueStatusBadge";
import { PriorityBadge } from "@/features/issue-management/components/PriorityBadge";
import { DashboardIssueSection } from "@/features/dashboard/DashboardIssueSection";
import { useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { PermissionGuard } from "@/utils/PermissionGuard";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { usePermissions } from "@/hooks/usePermissions";
import { useGetProfileQuery } from "@/redux/api/userApi";
import {
  getDefaultIssuesListPath,
  userCanReadAllIssues,
} from "@/features/issue-management/utils/issueListScope";

const FILTER_ALL = "__all__";

type StructureQueueView = "all" | "raised" | "assigned";

const QUEUE_TABS: { id: StructureQueueView; label: string }[] = [
  { id: "all", label: "All in structure" },
  { id: "raised", label: "Raised here" },
  { id: "assigned", label: "Assigned here" },
];

interface StructureIssuesPanelProps {
  structureId: string;
  structureName?: string;
  sideActions?: ActionButton[];
}

export default function StructureIssuesPanel({
  structureId,
  structureName,
  sideActions = [],
}: StructureIssuesPanelProps) {
  const router = useRouter();
  const { permissions } = usePermissions();
  const { data: profile } = useGetProfileQuery();
  const issuesHubHref = userCanReadAllIssues(permissions)
    ? "/complaints/all"
    : getDefaultIssuesListPath(permissions, profile?.department_id);
  const [pageIndex, setPageIndex] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [statusFilter, setStatusFilter] = useState(FILTER_ALL);
  const [priorityFilter, setPriorityFilter] = useState(FILTER_ALL);
  const [queueView, setQueueView] = useState<StructureQueueView>("all");
  const [includeChildren, setIncludeChildren] = useState(true);

  const { data: priorities = [] } = useGetPrioritiesQuery({ is_active: true });

  const statsParams = useMemo(
    () => ({
      structure_id: structureId,
      include_children: includeChildren,
      structure_scope: "tree" as const,
    }),
    [structureId, includeChildren]
  );

  const { data: stats, isLoading: loadingStats } =
    useGetIssueDashboardStatsQuery(statsParams);

  const listParams = useMemo(() => {
    const base: Parameters<typeof useGetIssuesQuery>[0] = {
      page: pageIndex + 1,
      limit: pageSize,
      structure_id: structureId,
      include_children: includeChildren,
      structure_scope:
        queueView === "all"
          ? "tree"
          : queueView === "raised"
            ? "origin"
            : "assigned",
      status:
        statusFilter !== FILTER_ALL ? (statusFilter as IssueStatus) : undefined,
      priority_id:
        priorityFilter !== FILTER_ALL ? priorityFilter : undefined,
    };
    return base;
  }, [
    pageIndex,
    pageSize,
    structureId,
    includeChildren,
    queueView,
    statusFilter,
    priorityFilter,
  ]);

  const { data: response, isLoading, isFetching } = useGetIssuesQuery(listParams);

  const issues = response?.data ?? [];
  const totalPages = response?.meta?.totalPages ?? 1;

  const columns: ColumnDef<Issue>[] = [
    { accessorKey: "title", header: "Title" },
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
      id: "origin",
      header: "Origin dept.",
      cell: ({ row }) => row.original.originDepartment?.name || "—",
    },
    {
      id: "location",
      header: "Current department",
      cell: ({ row }) => row.original.currentDepartment?.name || "—",
    },
    {
      id: "sla",
      header: "SLA due",
      cell: ({ row }) =>
        row.original.sla_due_at
          ? new Date(row.original.sla_due_at).toLocaleString()
          : "—",
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => (
        <Button
          variant="ghost"
          size="icon"
          onClick={() => router.push(`/complaints/${row.original.issue_id}`)}
        >
          <Eye className="h-4 w-4" />
        </Button>
      ),
    },
  ];

  const filters: FilterField[] = [
    {
      key: "status",
      label: "Status",
      type: "select",
      value: statusFilter,
      onChange: setStatusFilter,
      options: [
        { label: "All", value: FILTER_ALL },
        { label: "Open", value: "OPEN" },
        { label: "In progress", value: "IN_PROGRESS" },
        { label: "Assigned", value: "ASSIGNED" },
        { label: "Escalated", value: "ESCALATED" },
        { label: "Resolved", value: "RESOLVED" },
        { label: "Closed", value: "CLOSED" },
      ],
    },
    {
      key: "priority",
      label: "Priority",
      type: "select",
      value: priorityFilter,
      onChange: setPriorityFilter,
      options: [
        { label: "All", value: FILTER_ALL },
        ...priorities.map((p) => ({
          label: p.name,
          value: p.priority_id,
        })),
      ],
    },
    {
      key: "include_children",
      label: "Child structures",
      type: "select",
      value: includeChildren ? "yes" : "no",
      onChange: (v) => {
        setIncludeChildren(v === "yes");
        setPageIndex(0);
      },
      options: [
        { label: "Include", value: "yes" },
        { label: "This structure only", value: "no" },
      ],
    },
  ];

  const tableActions: ActionButton[] = [
    {
      label: "Open complaints hub",
      variant: "outline",
      onClick: () => router.push(issuesHubHref),
    },
  ];

  return (
    <div className="space-y-6">
      <DashboardIssueSection data={stats} isLoading={loadingStats} compact />

      <div className="flex flex-wrap gap-2 border-b pb-2">
        {QUEUE_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              setQueueView(tab.id);
              setPageIndex(0);
            }}
            className={cn(
              "px-4 py-2 text-sm font-medium rounded-t-md transition-colors",
              queueView === tab.id
                ? "bg-[#094C81] text-white"
                : "text-muted-foreground hover:bg-muted"
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <TableLayout
        title="Complaints"
        description={
          structureName
            ? `Complaints for ${structureName}${
                isLoading || isFetching
                  ? " — loading…"
                  : ` — ${response?.meta?.total ?? 0} total`
              }`
            : isLoading || isFetching
              ? "Loading…"
              : `${response?.meta?.total ?? 0} complaint(s)`
        }
        filters={filters}
        filterColumnsPerRow={3}
        actions={tableActions}
        sideActions={sideActions}
      >
        <PermissionGuard requireAll={["ISSUES:CREATE"]}>
          <div className="mb-4 flex justify-end">
            <Button variant="default" size="sm" asChild className="gap-1.5">
              <Link href="/complaints/create">
                <Plus className="h-4 w-4" />
                Raise complaint
              </Link>
            </Button>
          </div>
        </PermissionGuard>
        <DataTable
          columns={columns}
          data={issues}
          totalPageCount={Math.max(1, totalPages)}
          handlePagination={(idx, size) => {
            setPageIndex(idx);
            setPageSize(size);
          }}
          tablePageSize={pageSize}
          currentIndex={pageIndex}
        />
      </TableLayout>
    </div>
  );
}
