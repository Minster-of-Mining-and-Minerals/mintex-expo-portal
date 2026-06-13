"use strict";

const { Op } = require("sequelize");
const { formatDisplayInZone } = require("../utils/datetime");
const {
  User,
  Department,
  Structure,
  Issue,
  IssuePriority,
  Notification,
} = require("../models");
const { sendNotification } = require("../utils/notification");
const { getUserIdsWithPermission } = require("../utils/userPermissions");

const ISSUE_ENTITY_TYPE = "issue";
const SLA_BREACH_TITLE = "SLA deadline breached";

const ISSUE_HANDLER_PERMISSIONS = [
  ["issues", "read"],
  ["issues", "escalate"],
  ["issues", "assign"],
  ["issues", "resolve"],
];

async function findIssueHandlersInDepartment(departmentId, structureId, excludeUserIds = []) {
  if (!departmentId || !structureId) return [];

  const exclude = new Set((excludeUserIds || []).filter(Boolean));
  const users = await User.findAll({
    where: {
      department_id: departmentId,
      structure_id: structureId,
      is_active: true,
    },
    attributes: ["user_id"],
  });

  const candidateIds = users.map((u) => u.user_id).filter((id) => !exclude.has(id));
  if (!candidateIds.length) return [];

  const permitted = new Set();
  for (const [resource, action] of ISSUE_HANDLER_PERMISSIONS) {
    const ids = await getUserIdsWithPermission(candidateIds, resource, action);
    ids.forEach((id) => permitted.add(id));
  }
  return [...permitted];
}

function toRecipients(userIds) {
  return [...new Set(userIds)].map((id) => ({ id, type: "internal" }));
}

async function dispatch(userIds, title, message, issueId) {
  const unique = [...new Set((userIds || []).filter(Boolean))];
  if (!unique.length) return;
  try {
    await sendNotification(
      toRecipients(unique),
      title,
      message,
      null,
      { type: ISSUE_ENTITY_TYPE, id: issueId }
    );
  } catch (err) {
    console.error("[IssueNotification]", title, err.message);
  }
}

async function loadIssueContext(issueId) {
  const issue = await Issue.findByPk(issueId, {
    attributes: [
      "issue_id",
      "title",
      "status",
      "raised_by_user_id",
      "current_assigned_department_id",
      "current_assigned_structure_id",
      "sla_due_at",
    ],
    include: [
      { model: Department, as: "currentDepartment", attributes: ["name"] },
      { model: Structure, as: "currentStructure", attributes: ["name"] },
      { model: User, as: "raisedBy", attributes: ["user_id", "full_name"] },
      {
        model: IssuePriority,
        as: "priority",
        attributes: ["name", "color", "code"],
      },
    ],
  });
  return issue;
}

function priorityLabel(issue) {
  return issue?.priority?.name || "Unprioritized";
}

function issueLabel(issue) {
  const title = issue?.title || "Issue";
  return title.length > 80 ? `${title.slice(0, 77)}…` : title;
}

function fire(fn) {
  setImmediate(() => {
    fn().catch((err) => console.error("[IssueNotification]", err.message));
  });
}

async function notifyIssueCreated(issueId, actorUserId) {
  const issue = await loadIssueContext(issueId);
  if (!issue) return;

  const handlers = await findIssueHandlersInDepartment(
    issue.current_assigned_department_id,
    issue.current_assigned_structure_id,
    [actorUserId]
  );

  const deptName = issue.currentDepartment?.name || "your department";
  await dispatch(
    handlers,
    "New issue raised",
    `"${issueLabel(issue)}" was raised and assigned to ${deptName}. Review and take action.`,
    issueId
  );
}

async function notifyIssueEscalated(issueId, { isAutomatic = false, actorUserId } = {}) {
  const issue = await loadIssueContext(issueId);
  if (!issue) return;

  const exclude = [actorUserId].filter(Boolean);
  const handlers = await findIssueHandlersInDepartment(
    issue.current_assigned_department_id,
    issue.current_assigned_structure_id,
    exclude
  );

  const recipients = [...handlers];
  if (
    issue.raised_by_user_id &&
    issue.raised_by_user_id !== actorUserId &&
    !recipients.includes(issue.raised_by_user_id)
  ) {
    recipients.push(issue.raised_by_user_id);
  }

  const deptName = issue.currentDepartment?.name || "the next level";
  const prefix = isAutomatic ? "Issue auto-escalated" : "Issue escalated";
  await dispatch(
    recipients,
    prefix,
    `"${issueLabel(issue)}" was escalated to ${deptName}. Please review.`,
    issueId
  );
}

async function notifyIssueAssignedToUser(
  issueId,
  { toUserId, actorUserId, previousUserId }
) {
  const issue = await loadIssueContext(issueId);
  if (!issue || !toUserId) return;

  const actor = actorUserId
    ? await User.findByPk(actorUserId, { attributes: ["full_name"] })
    : null;
  const deptName = issue.currentDepartment?.name || "your department";
  const priority = priorityLabel(issue);

  await dispatch(
    [toUserId],
    "Issue assigned to you",
    `"${issueLabel(issue)}" was assigned to you by ${
      actor?.full_name || "a colleague"
    }. Department: ${deptName}. Priority: ${priority}.`,
    issueId
  );

  if (previousUserId && previousUserId !== toUserId && previousUserId !== actorUserId) {
    await dispatch(
      [previousUserId],
      "Issue reassigned",
      `"${issueLabel(issue)}" was reassigned to another team member.`,
      issueId
    );
  }
}

async function notifyIssueUserUnassigned(issueId, { removedUserId, actorUserId }) {
  if (!removedUserId || removedUserId === actorUserId) return;
  const issue = await loadIssueContext(issueId);
  if (!issue) return;

  await dispatch(
    [removedUserId],
    "Issue assignment removed",
    `You are no longer assigned to "${issueLabel(issue)}".`,
    issueId
  );
}

async function notifyIssueAssigned(issueId, { toDepartmentId, actorUserId }) {
  const issue = await loadIssueContext(issueId);
  if (!issue) return;

  const [targetDept] = await Promise.all([
    Department.findByPk(toDepartmentId, { attributes: ["name"] }),
  ]);

  const handlers = await findIssueHandlersInDepartment(
    toDepartmentId,
    issue.current_assigned_structure_id,
    [actorUserId]
  );

  const deptName = targetDept?.name || "a sub-department";
  await dispatch(
    handlers,
    "Issue assigned to your team",
    `"${issueLabel(issue)}" was assigned down to ${deptName}.`,
    issueId
  );
}

async function notifyIssueResolved(issueId, { actorUserId }) {
  const issue = await loadIssueContext(issueId);
  if (!issue) return;

  if (!issue.raised_by_user_id || issue.raised_by_user_id === actorUserId) return;

  await dispatch(
    [issue.raised_by_user_id],
    "Issue resolved",
    `"${issueLabel(issue)}" has been resolved. You can review and close it when satisfied.`,
    issueId
  );
}

async function notifyIssueClosed(issueId) {
  const issue = await loadIssueContext(issueId);
  if (!issue) return;

  const handlers = await findIssueHandlersInDepartment(
    issue.current_assigned_department_id,
    issue.current_assigned_structure_id,
    [issue.raised_by_user_id]
  );

  await dispatch(
    handlers,
    "Issue closed",
    `"${issueLabel(issue)}" was closed by the person who raised it.`,
    issueId
  );
}

async function notifyIssueReopened(issueId, { actorUserId }) {
  const issue = await loadIssueContext(issueId);
  if (!issue) return;

  const handlers = await findIssueHandlersInDepartment(
    issue.current_assigned_department_id,
    issue.current_assigned_structure_id,
    [actorUserId]
  );

  await dispatch(
    handlers,
    "Issue reopened",
    `"${issueLabel(issue)}" was reopened and needs attention again.`,
    issueId
  );
}

async function wasSlaBreachNotifiedRecently(issueId, withinHours = 24) {
  const since = new Date(Date.now() - withinHours * 60 * 60 * 1000);
  const existing = await Notification.findOne({
    where: {
      related_entity_type: ISSUE_ENTITY_TYPE,
      related_entity_id: issueId,
      title: SLA_BREACH_TITLE,
      created_at: { [Op.gte]: since },
    },
    attributes: ["notification_id"],
  });
  return Boolean(existing);
}

async function notifySlaBreached(issueId) {
  const issue = await loadIssueContext(issueId);
  if (!issue || !issue.sla_due_at) return;

  if (await wasSlaBreachNotifiedRecently(issueId)) return;

  const handlers = await findIssueHandlersInDepartment(
    issue.current_assigned_department_id,
    issue.current_assigned_structure_id,
    []
  );

  const recipients = [...handlers];
  if (issue.raised_by_user_id && !recipients.includes(issue.raised_by_user_id)) {
    recipients.push(issue.raised_by_user_id);
  }

  const due = formatDisplayInZone(issue.sla_due_at);
  await dispatch(
    recipients,
    SLA_BREACH_TITLE,
    `"${issueLabel(issue)}" has passed its SLA deadline (${due}). Immediate action may be required.`,
    issueId
  );
}

async function runSlaBreachNotifications() {
  const now = new Date();
  const issues = await Issue.findAll({
    where: {
      sla_due_at: { [Op.lte]: now },
      status: { [Op.notIn]: ["CLOSED", "RESOLVED"] },
    },
    attributes: ["issue_id"],
  });

  let sent = 0;
  for (const row of issues) {
    try {
      const before = await wasSlaBreachNotifiedRecently(row.issue_id);
      if (before) continue;
      await notifySlaBreached(row.issue_id);
      sent += 1;
    } catch (e) {
      console.error(`[SLA Notify] issue ${row.issue_id}:`, e.message);
    }
  }
  return sent;
}

module.exports = {
  notifyIssueCreated,
  notifyIssueEscalated,
  notifyIssueAssigned,
  notifyIssueResolved,
  notifyIssueClosed,
  notifyIssueReopened,
  notifySlaBreached,
  runSlaBreachNotifications,
  fireNotifyIssueCreated: (issueId, actorUserId) =>
    fire(() => notifyIssueCreated(issueId, actorUserId)),
  fireNotifyIssueEscalated: (issueId, opts) =>
    fire(() => notifyIssueEscalated(issueId, opts)),
  fireNotifyIssueAssigned: (issueId, opts) =>
    fire(() => notifyIssueAssigned(issueId, opts)),
  fireNotifyIssueAssignedToUser: (issueId, opts) =>
    fire(() => notifyIssueAssignedToUser(issueId, opts)),
  fireNotifyIssueUserUnassigned: (issueId, opts) =>
    fire(() => notifyIssueUserUnassigned(issueId, opts)),
  notifyIssueAssignedToUser,
  notifyIssueUserUnassigned,
  fireNotifyIssueResolved: (issueId, opts) =>
    fire(() => notifyIssueResolved(issueId, opts)),
  fireNotifyIssueClosed: (issueId) => fire(() => notifyIssueClosed(issueId)),
  fireNotifyIssueReopened: (issueId, opts) =>
    fire(() => notifyIssueReopened(issueId, opts)),
};
