"use strict";

const { v4: uuidv4 } = require("uuid");
const { Op } = require("sequelize");
const { Issue, IssueResolution, sequelize } = require("../models");
const issueService = require("./issueEscalationService");
const { logIssueActivity } = require("./issueActivityLogService");
const { linkResolutionAttachments } = require("./issueAttachmentService");
const { markClearPayload } = require("../utils/issueMarkHelpers");
const { listUsersWithPermission } = require("../utils/userPermissions");
const {
  GROUP_COMPLAINT_RESOURCE,
  userCanResolveGroupComplaint,
} = require("../utils/groupComplaintAccess");

async function getGroupIssueOrThrow(issueId, transaction) {
  const issue = await issueService.getIssueOrThrow(issueId, transaction, {
    allowGroup: true,
  });
  if (!issue.is_group_complaint) {
    const err = new Error("Group complaint not found.");
    err.status = 404;
    throw err;
  }
  return issue;
}

async function listGroupComplaintHandlers(query = {}) {
  return listUsersWithPermission(GROUP_COMPLAINT_RESOURCE, "access", query);
}

async function listGroupComplaints(query = {}) {
  const {
    status,
    priority_id,
    search,
    raised_by_user_id,
    page = 1,
    limit = 10,
  } = query;

  const where = { is_group_complaint: true };
  if (status) where.status = status;
  if (priority_id) where.priority_id = priority_id;
  if (raised_by_user_id) where.raised_by_user_id = raised_by_user_id;

  const { parsePagination, buildMeta, buildSearchCondition, mergeWhere } =
    require("../utils/pagination");
  const { page: p, limit: l, offset } = parsePagination({ page, limit });
  const finalWhere = mergeWhere(
    where,
    buildSearchCondition(
      search,
      ["ticket_number", "title", "reason", "customer_full_name", "customer_phone_number"],
      Op
    )
  );

  const { count, rows } = await Issue.findAndCountAll({
    where: finalWhere,
    include: issueService.ISSUE_INCLUDES,
    order: [["created_at", "DESC"]],
    limit: l,
    offset,
    distinct: true,
  });

  return {
    data: rows.map((row) => issueService.serializeIssue(row)),
    meta: buildMeta(count, p, l),
  };
}

async function getGroupComplaintById(issueId) {
  await getGroupIssueOrThrow(issueId);
  const data = await issueService.getIssueById(issueId);
  if (!data?.is_group_complaint) {
    const err = new Error("Group complaint not found.");
    err.status = 404;
    throw err;
  }
  return data;
}

async function createGroupComplaint(user, payload) {
  const { priority_id: _ignored, ...body } = payload || {};
  return issueService.createIssue(user, body, { isGroupComplaint: true });
}

async function updateGroupComplaintStatus(issueId, user, { status, note }) {
  const allowed = ["OPEN", "IN_PROGRESS"];
  if (!allowed.includes(status)) {
    const err = new Error(
      "Status must be OPEN or IN_PROGRESS. Use resolve to mark RESOLVED."
    );
    err.status = 400;
    throw err;
  }

  const t = await sequelize.transaction();
  try {
    const issue = await getGroupIssueOrThrow(issueId, t);
    if (["RESOLVED", "CLOSED"].includes(issue.status)) {
      const err = new Error(
        "Cannot change status of a resolved or closed group complaint."
      );
      err.status = 400;
      throw err;
    }

    const prevStatus = issue.status;
    await issue.update({ status, ...markClearPayload() }, { transaction: t });

    await logIssueActivity(
      {
        issue_id: issue.issue_id,
        action: "STATUS_UPDATED",
        actor_user_id: user.user_id,
        previous_status: prevStatus,
        new_status: status,
        note: note || `Status updated to ${status}`,
        metadata: { group_complaint: true },
      },
      t
    );

    await t.commit();
    return issueService.getIssueById(issueId);
  } catch (error) {
    await t.rollback();
    throw error;
  }
}

async function resolveGroupComplaint(
  issueId,
  user,
  { action_taken, note, attachment_ids = [] }
) {
  if (!userCanResolveGroupComplaint(user)) {
    const err = new Error("You do not have permission to resolve group complaints.");
    err.status = 403;
    throw err;
  }

  const t = await sequelize.transaction();
  try {
    const issue = await getGroupIssueOrThrow(issueId, t);
    if (issue.status === "CLOSED") {
      const err = new Error("Group complaint is already closed.");
      err.status = 400;
      throw err;
    }
    if (issue.status === "RESOLVED") {
      const err = new Error("Group complaint is already resolved.");
      err.status = 400;
      throw err;
    }

    const prevStatus = issue.status;
    const resolution = await IssueResolution.create(
      {
        resolution_id: uuidv4(),
        issue_id: issue.issue_id,
        resolved_by: user.user_id,
        action_taken,
        note,
        resolved_at: new Date(),
      },
      { transaction: t }
    );

    await linkResolutionAttachments(
      resolution.resolution_id,
      attachment_ids,
      user.user_id,
      t
    );

    await issue.update(
      { status: "RESOLVED", ...markClearPayload() },
      { transaction: t }
    );

    await logIssueActivity(
      {
        issue_id: issue.issue_id,
        action: "RESOLVED",
        actor_user_id: user.user_id,
        previous_status: prevStatus,
        new_status: "RESOLVED",
        note,
        metadata: {
          resolution_id: resolution.resolution_id,
          group_complaint: true,
        },
      },
      t
    );

    await t.commit();
    return issueService.getIssueById(issueId);
  } catch (error) {
    await t.rollback();
    throw error;
  }
}

module.exports = {
  listGroupComplaintHandlers,
  listGroupComplaints,
  getGroupComplaintById,
  createGroupComplaint,
  updateGroupComplaintStatus,
  resolveGroupComplaint,
};
