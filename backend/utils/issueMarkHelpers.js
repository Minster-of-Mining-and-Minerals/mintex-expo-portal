"use strict";

const TERMINAL_STATUSES = ["RESOLVED", "CLOSED"];
const MARKABLE_STATUSES = ["OPEN", "IN_PROGRESS", "ASSIGNED", "ESCALATED", "REOPENED"];

function assertCanMark(issue, userId) {
  if (TERMINAL_STATUSES.includes(issue.status)) {
    const err = new Error("Cannot mark a resolved or closed issue.");
    err.status = 400;
    throw err;
  }
  if (issue.marked_by_user_id && issue.marked_by_user_id !== userId) {
    const err = new Error("Issue is already marked by another user.");
    err.status = 409;
    throw err;
  }
  if (issue.marked_by_user_id === userId) {
    return;
  }
  if (!MARKABLE_STATUSES.includes(issue.status)) {
    const err = new Error("Issue cannot be marked in its current status.");
    err.status = 400;
    throw err;
  }
}

function assertMarkedByActor(issue, userId, { isAutomatic = false } = {}) {
  if (isAutomatic) return;
  if (!issue.marked_by_user_id) {
    const err = new Error(
      "You must mark this issue before escalating, assigning, or resolving it."
    );
    err.status = 403;
    throw err;
  }
  if (issue.marked_by_user_id !== userId) {
    const err = new Error(
      "Only the user who marked this issue can perform this action."
    );
    err.status = 403;
    throw err;
  }
  if (issue.status !== "PENDING") {
    const err = new Error("Issue must be in pending (marked) status to perform this action.");
    err.status = 403;
    throw err;
  }
}

function markClearPayload() {
  return {
    marked_by_user_id: null,
    marked_at: null,
    status_before_mark: null,
  };
}

module.exports = {
  TERMINAL_STATUSES,
  MARKABLE_STATUSES,
  assertCanMark,
  assertMarkedByActor,
  markClearPayload,
};
