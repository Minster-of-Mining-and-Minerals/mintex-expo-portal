import type { Structure } from "@/redux/types/structure";

export type IssueQueueView = "all" | "department" | "mine" | "tasks";

/** Sub-view on the My complaints page */
export type MyIssuesSubView = "raised" | "tasks";

export const ISSUE_FILTER_ALL = "__all__" as const;

export const ISSUE_READ_ALL_PERMISSION = "ISSUES:READ_ALL" as const;
export const ISSUE_READ_PERMISSION = "ISSUES:READ" as const;

const ISSUE_HANDLER_PERMISSIONS = [
  "ISSUES:ESCALATE",
  "ISSUES:ASSIGN",
  "ISSUES:RESOLVE",
  "ISSUES:UPDATE",
] as const;

export function userHasIssueHandlerPermissions(
  permissions: readonly string[] = []
): boolean {
  return ISSUE_HANDLER_PERMISSIONS.some((p) => permissions.includes(p));
}

/** Users whose primary issues entry is assigned tasks (read-only assignees). */
export function userIsIssueTasksPrimaryUser(
  permissions: readonly string[] = []
): boolean {
  return (
    permissions.includes(ISSUE_READ_PERMISSION) &&
    !userCanReadAllIssues(permissions) &&
    !userHasIssueHandlerPermissions(permissions)
  );
}

export type IssueDashboardStatsParams = {
  structure_id?: string;
  include_children?: boolean;
  structure_scope?: "origin" | "tree" | "assigned";
  raised_by_user_id?: string;
  assigned_to_user_id?: string;
  current_assigned_department_id?: string;
  current_assigned_department_scope?: "exact" | "subtree";
};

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
): "/complaints/all" | "/complaints/department" | "/complaints/mine" | "/complaints/tasks" {
  if (userCanReadAllIssues(permissions)) return "/complaints/all";
  if (userIsIssueTasksPrimaryUser(permissions)) return "/complaints/tasks";
  if (departmentId && userHasIssueHandlerPermissions(permissions)) {
    return "/complaints/department";
  }
  if (departmentId) return "/complaints/department";
  return "/complaints/mine";
}

/** Whether a nav child under Complaints should be shown for this user. */
export function isIssueNavChildVisible(
  childUrl: string,
  permissions: readonly string[],
  options?: { departmentId?: string | null }
): boolean {
  const { departmentId } = options ?? {};
  const tasksPrimary = userIsIssueTasksPrimaryUser(permissions);

  if (childUrl === "/complaints/tasks") return true;
  if (tasksPrimary) return false;
  if (childUrl === "/complaints/all") return userCanReadAllIssues(permissions);
  if (childUrl === "/complaints/department") return Boolean(departmentId);
  if (childUrl === "/complaints/mine") return true;
  return true;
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

/** Query params for issue dashboard stats — mirrors each queue's list scope. */
export function buildIssueQueueStatsParams(options: {
  queueView: IssueQueueView;
  mySubView?: MyIssuesSubView;
  permissions: readonly string[];
  profile?: {
    user_id?: string;
    structure_id?: string | null;
    department_id?: string | null;
    department?: { parent_id?: string | null; level?: number } | null;
  } | null;
  sectorFilterId?: string;
}): IssueDashboardStatsParams {
  const {
    queueView,
    mySubView = "raised",
    permissions,
    profile,
    sectorFilterId = ISSUE_FILTER_ALL,
  } = options;

  if (queueView === "tasks") {
    if (!profile?.user_id) return {};
    return { assigned_to_user_id: profile.user_id };
  }

  if (queueView === "mine") {
    if (!profile?.user_id) return {};
    if (mySubView === "tasks") {
      return { assigned_to_user_id: profile.user_id };
    }
    return { raised_by_user_id: profile.user_id };
  }

  if (queueView === "department") {
    if (!profile?.department_id) return {};
    const canReadAll = userCanReadAllIssues(permissions);
    const isRootDept = isRootDepartment(profile.department);
    const params: IssueDashboardStatsParams = {
      current_assigned_department_id: profile.department_id,
    };
    if (canReadAll && isRootDept && profile.structure_id) {
      params.current_assigned_department_scope = "subtree";
      params.structure_id = profile.structure_id;
    }
    return params;
  }

  const scope = buildAllIssuesScope({
    permissions,
    profileStructureId: profile?.structure_id,
    sectorFilterId,
  });

  const params: IssueDashboardStatsParams = {};
  if (scope.structure_id) params.structure_id = scope.structure_id;
  if (scope.structure_scope) params.structure_scope = scope.structure_scope;
  if (scope.include_children !== undefined) {
    params.include_children = scope.include_children;
  }
  return params;
}
