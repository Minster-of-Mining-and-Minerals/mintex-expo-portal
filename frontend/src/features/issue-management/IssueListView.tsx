"use client";

import { useState, useMemo } from "react";
import { ColumnDef } from "@tanstack/react-table";
import { Plus, Eye } from "lucide-react";
import { DataTable } from "@/features/template/component/tableList/DataTable";
import { TableLayout } from "@/features/template/component/tableList/TableLayout";
import type { FilterField, ActionButton } from "@/types/tableLayout";
import { useGetIssuesQuery } from "@/redux/api/issueApi";
import { useGetPrioritiesQuery } from "@/redux/api/issuePriorityApi";
import { useGetProfileQuery } from "@/redux/api/userApi";
import { useGetStructuresQuery } from "@/redux/api/structureApi";
import { LIST_ALL_PARAMS } from "@/redux/utils/paginatedResponse";
import type { Issue, IssueStatus } from "@/redux/types/issue";
import { IssueStatusBadge } from "./components/IssueStatusBadge";
import { PriorityBadge } from "./components/PriorityBadge";
import { useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { usePermissions } from "@/hooks/usePermissions";
import {
  buildAllIssuesScope,
  getSelectableSectors,
  isRootDepartment,
  userCanReadAllIssues,
  userHasGlobalIssueAccess,
  type IssueQueueView,
} from "./utils/issueListScope";

const FILTER_ALL = "__all__";

const QUEUE_META: Record<
  IssueQueueView,
  { title: string; description: string }
> = {
  all: {
    title: "All issues",
    description: "Issues across your permitted structure scope.",
  },
  department: {
    title: "Department queue",
    description: "Issues assigned to your department.",
  },
  mine: {
    title: "My issues",
    description: "Issues you have raised.",
  },
};

interface IssueListViewProps {
  queueView: IssueQueueView;
}

export function IssueListView({ queueView }: IssueListViewProps) {
  const [pageIndex, setPageIndex] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [statusFilter, setStatusFilter] = useState(FILTER_ALL);
  const [priorityFilter, setPriorityFilter] = useState(FILTER_ALL);
  const [sectorFilter, setSectorFilter] = useState(FILTER_ALL);

  const router = useRouter();
  const { check, permissions } = usePermissions();
  const canCreateIssue = check({ allPermissions: ["ISSUES:CREATE"] });
  const canReadAll = userCanReadAllIssues(permissions);

  const { data: profile } = useGetProfileQuery();
  const { data: priorities = [] } = useGetPrioritiesQuery({ is_active: true });
  const { data: structuresResponse } = useGetStructuresQuery({
    ...LIST_ALL_PARAMS,
    is_active: true,
  });

  const structures = structuresResponse?.data ?? [];
  const isGlobalViewer = userHasGlobalIssueAccess(
    permissions,
    profile?.structure_id
  );
  const isRootDept = isRootDepartment(profile?.department);
  const selectableSectors = useMemo(
    () =>
      getSelectableSectors(structures, {
        anchorStructureId: profile?.structure_id,
        globalAccess: isGlobalViewer,
      }),
    [structures, profile?.structure_id, isGlobalViewer]
  );

  const listParams = useMemo(() => {
    const base: Parameters<typeof useGetIssuesQuery>[0] = {
      page: pageIndex + 1,
      limit: pageSize,
      status:
        statusFilter !== FILTER_ALL ? (statusFilter as IssueStatus) : undefined,
      priority_id:
        priorityFilter !== FILTER_ALL ? priorityFilter : undefined,
    };

    if (queueView === "all") {
      const scope = buildAllIssuesScope({
        permissions,
        profileStructureId: profile?.structure_id,
        sectorFilterId: sectorFilter,
      });
      if (scope.structure_id) base.structure_id = scope.structure_id;
      if (scope.structure_scope) base.structure_scope = scope.structure_scope;
      if (scope.include_children !== undefined) {
        base.include_children = scope.include_children;
      }
    }

    if (queueView === "department" && profile?.department_id) {
      base.current_assigned_department_id = profile.department_id;
      if (canReadAll && isRootDept && profile.structure_id) {
        base.current_assigned_department_scope = "subtree";
        base.structure_id = profile.structure_id;
      }
    }

    if (queueView === "mine" && profile?.user_id) {
      base.raised_by_user_id = profile.user_id;
    }

    return base;
  }, [
    pageIndex,
    pageSize,
    statusFilter,
    priorityFilter,
    sectorFilter,
    queueView,
    profile?.department_id,
    profile?.structure_id,
    profile?.user_id,
    permissions,
    canReadAll,
    isRootDept,
  ]);

  const { data: response, isLoading, isFetching } = useGetIssuesQuery(listParams);

  const issues = response?.data ?? [];
  const totalPages = response?.meta?.totalPages ?? 1;

  const columns: ColumnDef<Issue>[] = [
    { accessorKey: "title", header: "Title" },
    {
      id: "sector",
      header: "Sector",
      cell: ({ row }) =>
        row.original.currentStructure?.name ||
        row.original.structure?.name ||
        "—",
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
          onClick={() => router.push(`/issues/${row.original.issue_id}`)}
        >
          <Eye className="h-4 w-4" />
        </Button>
      ),
    },
  ];

  const sectorFilterOptions = [
    {
      label: isGlobalViewer
        ? "All sectors (organization-wide)"
        : canReadAll
          ? "All sectors in my structure tree"
          : "My sector only",
      value: FILTER_ALL,
    },
    ...selectableSectors.map((s) => ({
      label: s.name,
      value: s.structure_id,
    })),
  ];

  const filters: FilterField[] = [
    ...(queueView === "all"
      ? [
          {
            key: "sector",
            label: "Sector",
            type: "select" as const,
            value: sectorFilter,
            onChange: (v: string) => {
              setSectorFilter(v);
              setPageIndex(0);
            },
            options: sectorFilterOptions,
          },
        ]
      : []),
    {
      key: "status",
      label: "Status",
      type: "select",
      value: statusFilter,
      onChange: setStatusFilter,
      options: [
        { label: "All", value: FILTER_ALL },
        { label: "Open", value: "OPEN" },
        { label: "Pending", value: "PENDING" },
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
  ];

  const scopeHint =
    queueView === "all"
      ? isGlobalViewer
        ? sectorFilter === FILTER_ALL
          ? "Viewing all issues across every sector."
          : `Filtering to sector: ${
              selectableSectors.find((s) => s.structure_id === sectorFilter)
                ?.name || "selected"
            }.`
        : canReadAll
          ? sectorFilter === FILTER_ALL
            ? "Viewing all issues in your structure and child structures."
            : "Viewing issues in the selected sector and its child structures."
          : "Viewing issues in your sector only."
      : queueView === "department"
        ? canReadAll && isRootDept
          ? "Issues assigned to your department and all departments below it."
          : "Issues currently assigned to your department."
        : "Issues you have raised.";

  const actions: ActionButton[] = canCreateIssue
    ? [
        {
          label: "Raise issue",
          icon: <Plus className="h-4 w-4" />,
          variant: "default",
          onClick: () => router.push("/issues/create"),
        },
      ]
    : [];

  const meta = QUEUE_META[queueView];

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">{scopeHint}</p>
      {queueView === "all" && !canReadAll && (
        <p className="text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
          Limited to your sector. Request <span className="font-medium">ISSUES:READ_ALL</span>{" "}
          to include child structures.
        </p>
      )}

      <TableLayout
        title={meta.title}
        description={
          isLoading || isFetching
            ? "Loading…"
            : `${response?.meta?.total ?? 0} issue(s) · ${meta.description}`
        }
        filters={filters}
        filterColumnsPerRow={queueView === "all" ? 3 : 2}
        actions={actions}
      >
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
