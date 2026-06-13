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
import { IssueQueueStats } from "./IssueQueueStats";
import { cn } from "@/lib/utils";
import {
  buildAllIssuesScope,
  getSelectableSectors,
  isRootDepartment,
  ISSUE_FILTER_ALL,
  userCanReadAllIssues,
  userHasGlobalIssueAccess,
  userIsIssueTasksPrimaryUser,
  type IssueQueueView,
  type MyIssuesSubView,
} from "./utils/issueListScope";

const FILTER_ALL = ISSUE_FILTER_ALL;

const QUEUE_META: Record<
  IssueQueueView,
  { title: string; description: string }
> = {
  all: {
    title: "All complaints",
    description: "Complaints across your permitted structure scope.",
  },
  department: {
    title: "Department queue",
    description: "Complaints assigned to your department.",
  },
  mine: {
    title: "My complaints",
    description: "Complaints you have raised.",
  },
  tasks: {
    title: "My tasks",
    description: "Complaints assigned directly to you.",
  },
};

interface IssueListViewProps {
  queueView: IssueQueueView;
}

const MINE_SUB_TABS: { id: MyIssuesSubView; label: string }[] = [
  { id: "raised", label: "Raised by me" },
  { id: "tasks", label: "My tasks" },
];

export function IssueListView({ queueView }: IssueListViewProps) {
  const [pageIndex, setPageIndex] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [statusFilter, setStatusFilter] = useState(FILTER_ALL);
  const [priorityFilter, setPriorityFilter] = useState(FILTER_ALL);
  const [sectorFilter, setSectorFilter] = useState<string>(FILTER_ALL);
  const [mySubView, setMySubView] = useState<MyIssuesSubView>("raised");

  const router = useRouter();
  const { check, canAny, permissions } = usePermissions();
  const canCreateIssue = check({ allPermissions: ["ISSUES:CREATE"] });
  const canReadAll = userCanReadAllIssues(permissions);
  const canHandleIssue = canAny([
    "ISSUES:ESCALATE",
    "ISSUES:ASSIGN",
    "ISSUES:RESOLVE",
    "ISSUES:UPDATE",
  ]);
  const tasksPrimary = userIsIssueTasksPrimaryUser(permissions);
  const isTasksView = queueView === "tasks";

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

    if ((queueView === "tasks" || (queueView === "mine" && mySubView === "tasks")) && profile?.user_id) {
      base.assigned_to_user_id = profile.user_id;
    } else if (queueView === "mine" && profile?.user_id) {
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
    mySubView,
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

  const issueDetailHref = (issue: Issue) => {
    if (isTasksView || tasksPrimary) {
      return `/complaints/mine/${issue.issue_id}`;
    }
    if (queueView === "mine" && mySubView === "raised") {
      return `/complaints/mine/${issue.issue_id}`;
    }
    if (queueView === "mine" && mySubView === "tasks" && !canHandleIssue) {
      return `/complaints/mine/${issue.issue_id}`;
    }
    return `/complaints/${issue.issue_id}`;
  };

  const columns: ColumnDef<Issue>[] = [
    {
      id: "ticket",
      header: "Ticket",
      cell: ({ row }) => (
        <span className="font-mono text-xs">
          {row.original.ticket_number || row.original.title}
        </span>
      ),
    },
    {
      id: "customer",
      header: "Customer",
      cell: ({ row }) => row.original.customer_full_name || "—",
    },
    {
      id: "category",
      header: "Category",
      cell: ({ row }) => row.original.category?.name || "—",
    },
    ...(isTasksView || (queueView === "mine" && mySubView === "tasks")
      ? []
      : [
          {
            id: "sector",
            header: "Sector",
            cell: ({ row }: { row: { original: Issue } }) =>
              row.original.currentStructure?.name ||
              row.original.structure?.name ||
              "—",
          },
        ]),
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
    ...(queueView === "department" ||
    isTasksView ||
    (queueView === "mine" && mySubView === "tasks")
      ? [
          {
            id: "assignee",
            header:
              isTasksView || (queueView === "mine" && mySubView === "tasks")
                ? "Role"
                : "Assigned to",
            cell: ({ row }: { row: { original: Issue } }) => {
              const names = row.original.assignedUsers?.map((u) => u.full_name);
              if (names?.length) return names.join(", ");
              return isTasksView || queueView === "mine" ? "—" : "Department queue";
            },
          },
        ]
      : []),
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
          onClick={() => router.push(issueDetailHref(row.original))}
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
          ? "Viewing all complaints across every sector."
          : `Filtering to sector: ${
              selectableSectors.find((s) => s.structure_id === sectorFilter)
                ?.name || "selected"
            }.`
        : canReadAll
          ? sectorFilter === FILTER_ALL
            ? "Viewing all complaints in your structure and child structures."
            : "Viewing complaints in the selected sector and its child structures."
          : "Viewing complaints in your sector only."
      : queueView === "department"
        ? canReadAll && isRootDept
          ? "Complaints assigned to your department and all departments below it."
          : "Complaints currently assigned to your department."
        : isTasksView
          ? "Only complaints assigned directly to you are listed here."
          : "Complaints you have raised.";

  const actions: ActionButton[] = canCreateIssue
    ? [
        {
          label: "Raise complaint",
          icon: <Plus className="h-4 w-4" />,
          variant: "default",
          onClick: () => router.push("/complaints/create"),
        },
      ]
    : [];

  const meta =
    queueView === "mine"
      ? mySubView === "tasks"
        ? QUEUE_META.tasks
        : QUEUE_META.mine
      : QUEUE_META[queueView];

  return (
    <div className="space-y-6">
      <IssueQueueStats
        queueView={queueView}
        mySubView={queueView === "mine" ? mySubView : undefined}
        sectorFilterId={queueView === "all" ? sectorFilter : undefined}
      />

      {queueView === "mine" && !tasksPrimary && (
        <div className="flex flex-wrap gap-2 border-b pb-2">
          {MINE_SUB_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setMySubView(tab.id);
                setPageIndex(0);
              }}
              className={cn(
                "px-4 py-2 text-sm font-medium rounded-t-md transition-colors",
                mySubView === tab.id
                  ? "bg-[#094C81] text-white"
                  : "text-muted-foreground hover:bg-muted"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}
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
            : `${response?.meta?.total ?? 0} complaint(s) · ${meta.description}`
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
