"use client";

import { useMemo } from "react";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { useGetDepartmentsQuery } from "@/redux/api/departmentApi";
import { LIST_ALL_PARAMS } from "@/redux/utils/paginatedResponse";
import { buildDepartmentTree } from "@/utils/buildDepartmentTree";
import type { Department } from "@/redux/types/department";

function collectDescendantIds(
  flat: Department[],
  parentId: string
): string[] {
  const direct = flat.filter((d) => d.parent_id === parentId);
  return direct.flatMap((d) => [
    d.department_id,
    ...collectDescendantIds(flat, d.department_id),
  ]);
}

interface TreeNodeProps {
  node: Department;
  depth: number;
  selectedId: string;
  onSelect: (id: string) => void;
}

function TreeNode({ node, depth, selectedId, onSelect }: TreeNodeProps) {
  const hasChildren = Boolean(node.children?.length);
  const isSelected = selectedId === node.department_id;

  return (
    <div>
      <button
        type="button"
        onClick={() => onSelect(node.department_id)}
        className={cn(
          "flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm transition-colors",
          isSelected
            ? "bg-[#094C81] text-white"
            : "hover:bg-muted"
        )}
        style={{ paddingLeft: `${depth * 16 + 8}px` }}
      >
        {hasChildren ? (
          <ChevronRight className="h-4 w-4 shrink-0 opacity-60" />
        ) : (
          <span className="w-4" />
        )}
        <span className="truncate">{node.name}</span>
      </button>
      {node.children?.map((child) => (
        <TreeNode
          key={child.department_id}
          node={child}
          depth={depth + 1}
          selectedId={selectedId}
          onSelect={onSelect}
        />
      ))}
    </div>
  );
}

interface DepartmentTreeSelectProps {
  structureId: string;
  parentDepartmentId: string;
  value: string;
  onChange: (departmentId: string) => void;
  disabled?: boolean;
}

export function DepartmentTreeSelect({
  structureId,
  parentDepartmentId,
  value,
  onChange,
  disabled,
}: DepartmentTreeSelectProps) {
  const { data: response, isLoading } = useGetDepartmentsQuery(
    { ...LIST_ALL_PARAMS, structure_id: structureId, is_active: true },
    { skip: !structureId || !parentDepartmentId }
  );

  const assignableTree = useMemo(() => {
    const flat = response?.data ?? [];
    if (!flat.length || !parentDepartmentId) return [];

    const descendantIds = new Set(
      collectDescendantIds(flat, parentDepartmentId)
    );
    const filtered = flat.filter((d) => descendantIds.has(d.department_id));
    return buildDepartmentTree(filtered);
  }, [response?.data, parentDepartmentId]);

  if (disabled) {
    return (
      <p className="text-sm text-muted-foreground">
        Assignment is not available for this complaint.
      </p>
    );
  }

  if (isLoading) {
    return <p className="text-sm text-muted-foreground">Loading departments…</p>;
  }

  if (assignableTree.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No child departments available for downward assignment.
      </p>
    );
  }

  return (
    <div className="max-h-56 overflow-y-auto rounded-md border p-2">
      {assignableTree.map((root) => (
        <TreeNode
          key={root.department_id}
          node={root}
          depth={0}
          selectedId={value}
          onSelect={onChange}
        />
      ))}
    </div>
  );
}
