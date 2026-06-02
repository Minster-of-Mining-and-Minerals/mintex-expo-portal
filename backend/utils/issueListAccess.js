"use strict";

const { Op } = require("sequelize");
const { getDescendantStructureIds } = require("./structureTree");
const { Issue, IssueUserAssignment } = require("../models");

const PERM_READ_ALL = "issues:read_all";
const PERM_READ = "issues:read";
const HANDLER_PERMS = [
  "issues:escalate",
  "issues:assign",
  "issues:resolve",
  "issues:update",
];

function userCanReadAllIssues(user) {
  return Boolean(user?.permissions?.includes(PERM_READ_ALL));
}

function userHasIssueRead(user) {
  return Boolean(user?.permissions?.includes(PERM_READ));
}

function userHasIssueHandlerPermissions(user) {
  const perms = user?.permissions || [];
  return HANDLER_PERMS.some((p) => perms.includes(p));
}

function userHasGlobalIssueAccess(user) {
  return userCanReadAllIssues(user) && !user?.structure_id;
}

/**
 * Resolve allowed structure ids for filtering (user's structure + descendants).
 */
async function getAllowedStructureIds(user) {
  if (!user?.structure_id) return null;
  return getDescendantStructureIds(user.structure_id);
}

/**
 * Merge/enforce query params for GET /issues based on user permissions.
 */
async function mergeIssueListQuery(query, user) {
  const merged = { ...query };
  const canReadAll = userCanReadAllIssues(user);
  const isGlobal = userHasGlobalIssueAccess(user);

  const isMineQueue = Boolean(merged.raised_by_user_id);
  const isTasksQueue = Boolean(merged.assigned_to_user_id);
  const isDeptQueue = Boolean(merged.current_assigned_department_id);

  if (isMineQueue || isTasksQueue || isDeptQueue) {
    if (isTasksQueue) {
      merged.assigned_to_user_id = user?.user_id || null;
      delete merged.raised_by_user_id;
      delete merged.current_assigned_department_id;
      delete merged.current_assigned_department_scope;
      if (!merged.assigned_to_user_id) {
        merged.__denyAll = true;
      }
      return merged;
    }
    if (isMineQueue) {
      merged.raised_by_user_id = user?.user_id || null;
      delete merged.assigned_to_user_id;
      delete merged.current_assigned_department_id;
      delete merged.current_assigned_department_scope;
      if (!merged.raised_by_user_id) {
        merged.__denyAll = true;
      }
      return merged;
    }
    if (isDeptQueue && merged.current_assigned_department_scope === "subtree") {
      if (!canReadAll && user?.structure_id) {
        merged.current_assigned_department_scope = "exact";
      }
      if (!merged.structure_id && user?.structure_id) {
        merged.structure_id = user.structure_id;
      }
    }
    return merged;
  }

  const explicitStructureId =
    merged.structure_id && String(merged.structure_id).trim()
      ? merged.structure_id
      : null;

  if (isGlobal) {
    if (explicitStructureId) {
      merged.structure_id = explicitStructureId;
      merged.structure_scope = merged.structure_scope || "assigned";
      merged.include_children =
        merged.include_children === false ||
        merged.include_children === "false"
          ? "false"
          : "true";
    } else {
      delete merged.structure_id;
      delete merged.structure_scope;
      delete merged.include_children;
    }
    return merged;
  }

  if (!user?.structure_id) {
    merged.__denyAll = true;
    return merged;
  }

  const allowedIds = await getAllowedStructureIds(user);

  if (explicitStructureId) {
    if (!allowedIds.includes(explicitStructureId)) {
      const err = new Error(
        "You may only filter issues within your structure and its child structures."
      );
      err.status = 403;
      throw err;
    }
    merged.structure_id = explicitStructureId;
    merged.structure_scope = merged.structure_scope || "assigned";
    merged.include_children =
      canReadAll &&
      merged.include_children !== false &&
      merged.include_children !== "false"
        ? "true"
        : "false";
    return merged;
  }

  if (canReadAll) {
    merged.structure_id = user.structure_id;
    merged.structure_scope = "assigned";
    merged.include_children = "true";
    return merged;
  }

  merged.structure_id = user.structure_id;
  merged.structure_scope = "assigned";
  merged.include_children = "false";
  return merged;
}

function applyDenyAllWhere(where) {
  where.issue_id = { [Op.eq]: null };
}

/**
 * Ensures the user may view a single issue (GET /issues/:id, timeline, etc.).
 */
async function assertCanViewIssue(issueId, user) {
  const issue = await Issue.findByPk(issueId, {
    attributes: [
      "issue_id",
      "raised_by_user_id",
      "structure_id",
      "current_assigned_department_id",
      "is_group_complaint",
    ],
  });
  if (!issue) {
    const err = new Error("Issue not found.");
    err.status = 404;
    throw err;
  }

  if (issue.is_group_complaint) {
    const err = new Error("Issue not found.");
    err.status = 404;
    throw err;
  }

  if (userCanReadAllIssues(user)) {
    return issue;
  }

  if (userHasIssueHandlerPermissions(user)) {
    if (!user?.structure_id) {
      const err = new Error("You do not have access to this issue.");
      err.status = 403;
      throw err;
    }
    const allowedIds = await getAllowedStructureIds(user);
    if (
      issue.structure_id &&
      allowedIds?.length &&
      !allowedIds.includes(issue.structure_id)
    ) {
      const err = new Error("You do not have access to this issue.");
      err.status = 403;
      throw err;
    }
    return issue;
  }

  if (!userHasIssueRead(user)) {
    const err = new Error("You do not have access to this issue.");
    err.status = 403;
    throw err;
  }

  if (issue.raised_by_user_id === user.user_id) {
    return issue;
  }

  const assignment = await IssueUserAssignment.findOne({
    where: { issue_id: issueId, user_id: user.user_id },
    attributes: ["issue_user_assignment_id"],
  });
  if (assignment) {
    return issue;
  }

  const err = new Error("You do not have access to this issue.");
  err.status = 403;
  throw err;
}

module.exports = {
  PERM_READ_ALL,
  PERM_READ,
  HANDLER_PERMS,
  userCanReadAllIssues,
  userHasIssueRead,
  userHasIssueHandlerPermissions,
  userHasGlobalIssueAccess,
  getAllowedStructureIds,
  mergeIssueListQuery,
  applyDenyAllWhere,
  assertCanViewIssue,
};
