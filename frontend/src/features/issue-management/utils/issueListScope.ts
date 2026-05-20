import type { Structure } from "@/redux/types/structure";

export type IssueQueueView = "all" | "department" | "mine";

export const ISSUE_READ_ALL_PERMISSION = "ISSUES:READ_ALL" as const;

export function userCanReadAllIssues(
  permissions: readonly string[] = []
): boolean {
  return permissions.includes(ISSUE_READ_ALL_PERMISSION);
}

export function userHasGlobalIssueAccess(
  permissions: readonly string[],
  structureId?: string | null
): boolean {
  return userCanReadAllIssues(permissions) && !structureId;
}

export function isRootDepartment(department?: {
  parent_id?: string | null;
  level?: number;
} | null): boolean {
  if (!department) return false;
  if (department.parent_id == null) return true;
  return department.level === 0;
}

export function resolveRootStructureId(
  structures: Structure[],
  structureId?: string | null
): string | undefined {
  if (!structureId) return undefined;
  const byId = new Map(structures.map((s) => [s.structure_id, s]));
  let current = byId.get(structureId);
  if (!current) return structureId;
  while (current.parent_id) {
    const parent = byId.get(current.parent_id);
    if (!parent) break;
    current = parent;
  }
  return current.structure_id;
}

/** Structures the user may pick in the sector filter. */
export function getSelectableSectors(
  structures: Structure[],
  options: {
    anchorStructureId?: string | null;
    globalAccess?: boolean;
  }
): Structure[] {
  const { anchorStructureId, globalAccess } = options;
  const active = structures.filter((s) => s.is_active !== false);

  if (globalAccess) {
    return [...active].sort(
      (a, b) => a.level - b.level || a.name.localeCompare(b.name)
    );
  }

  if (!anchorStructureId) return [];

  const inTree = new Set<string>();
  const collect = (id: string) => {
    inTree.add(id);
    active
      .filter((s) => s.parent_id === id)
      .forEach((child) => collect(child.structure_id));
  };
  collect(anchorStructureId);

  return active
    .filter((s) => inTree.has(s.structure_id))
    .sort((a, b) => a.level - b.level || a.name.localeCompare(b.name));
}

export function getDefaultIssuesListPath(
  permissions: readonly string[],
  departmentId?: string | null
): "/issues/all" | "/issues/department" | "/issues/mine" {
  if (userCanReadAllIssues(permissions)) return "/issues/all";
  if (departmentId) return "/issues/department";
  return "/issues/mine";
}

export function buildAllIssuesScope(params: {
  permissions: readonly string[];
  profileStructureId?: string | null;
  sectorFilterId: string;
}): {
  structure_id?: string;
  structure_scope?: "assigned";
  include_children?: boolean;
} {
  const { permissions, profileStructureId, sectorFilterId } = params;
  const canReadAll = userCanReadAllIssues(permissions);
  const isGlobal = userHasGlobalIssueAccess(permissions, profileStructureId);
  const explicitSector =
    sectorFilterId !== "__all__" ? sectorFilterId : undefined;

  if (isGlobal) {
    if (explicitSector) {
      return {
        structure_id: explicitSector,
        structure_scope: "assigned",
        include_children: true,
      };
    }
    return {};
  }

  if (!profileStructureId) {
    return {
      structure_scope: "assigned",
      include_children: false,
    };
  }

  if (explicitSector) {
    return {
      structure_id: explicitSector,
      structure_scope: "assigned",
      include_children: canReadAll,
    };
  }

  if (canReadAll) {
    return {
      structure_id: profileStructureId,
      structure_scope: "assigned",
      include_children: true,
    };
  }

  return {
    structure_id: profileStructureId,
    structure_scope: "assigned",
    include_children: false,
  };
}
