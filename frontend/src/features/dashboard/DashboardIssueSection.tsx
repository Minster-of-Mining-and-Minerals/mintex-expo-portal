"use client";

import Link from "next/link";
import { format } from "date-fns";
import {
  AlertTriangle,
  ArrowUpCircle,
  CheckCircle2,
  Clock,
  ExternalLink,
  Inbox,
  Layers,
  ListTodo,
} from "lucide-react";
import { DashboardStatCard } from "./DashboardStatCard";
import { IssueCategoryBarChart, IssuePriorityPieChart, IssueStatusBarChart } from "./DashboardIssueCharts";
import type { IssueDashboardStats } from "@/redux/types/issue";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { usePermissions } from "@/hooks/usePermissions";
import { useGetProfileQuery } from "@/redux/api/userApi";
import {
  getDefaultIssuesListPath,
  userCanReadAllIssues,
} from "@/features/issue-management/utils/issueListScope";

function StatCardSkeleton() {
  return (
    <div className="rounded-2xl border bg-gradient-to-br from-muted/40 to-white p-5 shadow-sm">
      <div className="flex justify-between gap-3">
        <Skeleton className="h-3 w-20" />
        <Skeleton className="h-10 w-10 rounded-xl" />
      </div>
      <Skeleton className="mt-4 h-8 w-16" />
    </div>
  );
}

interface DashboardIssueSectionProps {
  data?: IssueDashboardStats;
  isLoading?: boolean;
  /** Compact layout for complaint management page */
  compact?: boolean;
  /** Hide section title when analytics tabs provide context (main dashboard) */
  embedded?: boolean;
}

export function DashboardIssueSection({
  data,
  isLoading,
  compact = false,
  embedded = false,
}: DashboardIssueSectionProps) {
  const fmt = (n?: number) => (n ?? 0).toLocaleString();
  const { permissions } = usePermissions();
  const { data: profile } = useGetProfileQuery();
  const canReadAll = userCanReadAllIssues(permissions);
  const issuesHubHref = canReadAll
    ? "/complaints/all"
    : getDefaultIssuesListPath(permissions, profile?.department_id);

  return (
    <section className="space-y-4">
      {!compact && !embedded && (
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-[#094C81]/80">
              Complaint escalation
            </p>
            <h2 className="text-lg font-semibold text-golden-dark tracking-tight">
              Complaint management
            </h2>
            <p className="text-sm text-muted-foreground">
              Escalation queues, SLA health, and resolution pipeline
            </p>
          </div>
          <Button variant="outline" size="sm" asChild className="gap-1.5">
            <Link href={issuesHubHref}>
              {canReadAll ? "View all complaints" : "Open complaints"}
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
      )}

      {!compact && embedded && (
        <div className="flex justify-end">
          <Button variant="outline" size="sm" asChild className="gap-1.5">
            <Link href={issuesHubHref}>
              {canReadAll ? "View all complaints" : "Open complaints"}
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
      )}

      {isLoading && !data ? (
        <div
          className={
            compact
              ? "grid gap-4 grid-cols-2 sm:grid-cols-3 lg:grid-cols-5"
              : "grid gap-4 grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7"
          }
        >
          {Array.from({ length: compact ? 5 : 7 }).map((_, i) => (
            <StatCardSkeleton key={i} />
          ))}
        </div>
      ) : (
        <div
          className={
            compact
              ? "grid gap-4 grid-cols-2 sm:grid-cols-3 lg:grid-cols-5"
              : "grid gap-4 grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7"
          }
        >
          {!compact && (
            <DashboardStatCard
              title="Total complaints"
              value={fmt(data?.total)}
              icon={Layers}
              variant="issue-total"
            />
          )}
          <DashboardStatCard
            title="Open"
            value={fmt(data?.open)}
            icon={Inbox}
            variant="issue-open"
          />
          <DashboardStatCard
            title="Escalated"
            value={fmt(data?.escalated)}
            icon={ArrowUpCircle}
            variant="issue-escalated"
          />
          <DashboardStatCard
            title="Resolved"
            value={fmt(data?.resolved)}
            icon={CheckCircle2}
            variant="issue-resolved"
            subtitle={compact ? undefined : "Awaiting creator closure"}
          />
          {!compact && (
            <DashboardStatCard
              title="Pending closure"
              value={fmt(data?.pending_closure)}
              icon={Clock}
              variant="issue-resolved"
            />
          )}
          <DashboardStatCard
            title="Closed"
            value={fmt(data?.closed)}
            icon={ListTodo}
            variant="issue-closed"
          />
          <DashboardStatCard
            title="SLA breached"
            value={fmt(data?.sla_breached)}
            icon={AlertTriangle}
            variant="issue-sla"
          />
        </div>
      )}

      {!compact && (
        <>
          <div className="grid gap-5 md:grid-cols-2">
            <IssueStatusBarChart data={data} />
            <IssuePriorityPieChart data={data} />
          </div>

          <IssueCategoryBarChart data={data} />

          {(data?.sla_breached_recent?.length ?? 0) > 0 && (
            <Card className="overflow-hidden rounded-2xl border border-rose-200/80 bg-gradient-to-br from-rose-50/80 to-white shadow-md">
              <CardHeader className="border-b border-rose-100 pb-4">
                <CardTitle className="flex items-center gap-2 text-base text-rose-800">
                  <AlertTriangle className="h-5 w-5" />
                  SLA breached — needs attention
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4">
                <ul className="space-y-2">
                  {data!.sla_breached_recent.map((issue) => (
                    <li key={issue.issue_id}>
                      <Link
                        href={`/complaints/${issue.issue_id}`}
                        className="flex items-center justify-between gap-3 rounded-xl border border-transparent bg-white/80 px-3 py-2.5 transition-colors hover:border-rose-200 hover:bg-white"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium font-mono">
                            {issue.ticket_number || issue.title}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Due{" "}
                            {issue.sla_due_at
                              ? format(new Date(issue.sla_due_at), "MMM d, yyyy · h:mm a")
                              : "—"}
                          </p>
                        </div>
                        {issue.priority && (
                          <Badge
                            variant="outline"
                            className="shrink-0 text-[10px]"
                            style={{
                              borderColor: issue.priority.color,
                              color: issue.priority.color,
                            }}
                          >
                            {issue.priority.name}
                          </Badge>
                        )}
                      </Link>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}
        </>
      )}

      {compact && (data?.sla_breached_recent?.length ?? 0) > 0 && (
        <Card className="border-red-200 shadow-sm">
          <CardHeader>
            <CardTitle className="text-red-700 flex items-center gap-2 text-sm">
              <AlertTriangle className="h-4 w-4" />
              SLA breached complaints
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm">
              {data!.sla_breached_recent.slice(0, 5).map((issue) => (
                <li key={issue.issue_id} className="flex justify-between gap-4">
                  <Link
                    href={`/complaints/${issue.issue_id}`}
                    className="font-medium truncate hover:underline"
                  >
                    {issue.ticket_number || issue.title}
                  </Link>
                  <span className="text-muted-foreground shrink-0 text-xs">
                    {issue.sla_due_at
                      ? format(new Date(issue.sla_due_at), "MMM d, h:mm a")
                      : "—"}
                  </span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </section>
  );
}

