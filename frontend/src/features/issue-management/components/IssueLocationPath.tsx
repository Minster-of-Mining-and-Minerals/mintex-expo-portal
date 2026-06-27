"use client";

import { useMemo } from "react";
import { ChevronRight, Building2, GitBranch } from "lucide-react";
import { useGetDepartmentsQuery } from "@/redux/api/departmentApi";
import { LIST_ALL_PARAMS } from "@/redux/utils/paginatedResponse";
import type { Issue } from "@/redux/types/issue";

function buildDepartmentPath(
  flat: { department_id: string; parent_id?: string | null; name: string }[],
  leafId: string
): string[] {
  const names: string[] = [];
  let currentId: string | null = leafId;
  while (currentId) {
    const node = flat.find((d) => d.department_id === currentId);
    if (!node) break;
    names.unshift(node.name);
    currentId = node.parent_id ?? null;
  }
  return names;
}

interface IssueLocationPathProps {
  issue: Issue;
  variant?: "default" | "inline";
}

export function IssueLocationPath({
  issue,
  variant = "default",
}: IssueLocationPathProps) {
  const structureId = issue.current_assigned_structure_id;
  const departmentId = issue.current_assigned_department_id;

  const { data: deptsResponse } = useGetDepartmentsQuery(
    { ...LIST_ALL_PARAMS, structure_id: structureId, is_active: true },
    { skip: !structureId }
  );

  const deptPath = useMemo(() => {
    const flat = deptsResponse?.data ?? [];
    if (!departmentId || !flat.length) return [];
    return buildDepartmentPath(flat, departmentId);
  }, [deptsResponse?.data, departmentId]);

  const fallbackDepartmentName = issue.currentDepartment?.name?.trim() || "";
  const hasPath = deptPath.length > 0 || fallbackDepartmentName.length > 0;

  if (!hasPath) {
    return null;
  }

  const pathContent = deptPath.length ? (
    <span className="flex flex-wrap items-center gap-0.5">
      {deptPath.map((name, i) => (
        <span key={`${name}-${i}`} className="flex items-center gap-0.5">
          {i > 0 && <ChevronRight className="h-3 w-3 text-muted-foreground" />}
          <span
            className={
              i === deptPath.length - 1 ? "font-semibold text-primary" : ""
            }
          >
            {name}
          </span>
        </span>
      ))}
    </span>
  ) : (
    <span className="font-semibold text-primary">{fallbackDepartmentName}</span>
  );

  if (variant === "inline") {
    return (
      <div className="flex flex-wrap items-center gap-2 text-sm rounded-md bg-muted/20 border border-border/60 px-2.5 py-1.5">
        <GitBranch className="h-3.5 w-3.5 text-primary shrink-0" />
        <span className="text-xs font-semibold text-muted-foreground shrink-0">
          Assignment path
        </span>
        {pathContent}
      </div>
    );
  }

  return (
    <div className="rounded-md border border-border/70 bg-muted/25 p-2.5 space-y-2 text-sm">
      <div className="flex items-center gap-2 flex-wrap">
        <Building2 className="h-3.5 w-3.5 text-primary" />
        <span className="text-xs font-semibold text-muted-foreground">Structure</span>
        <span>{issue.currentStructure?.name || ""}</span>
      </div>
      <div className="flex items-start gap-2 flex-wrap">
        <GitBranch className="h-3.5 w-3.5 text-primary mt-0.5 shrink-0" />
        <span className="text-xs font-semibold text-muted-foreground shrink-0">
          Department path
        </span>
        {pathContent}
      </div>
    </div>
  );
}
