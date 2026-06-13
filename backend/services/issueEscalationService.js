"use strict";

const { v4: uuidv4 } = require("uuid");
const { Op, fn, col, UniqueConstraintError } = require("sequelize");
const { getDescendantStructureIds } = require("../utils/structureTree");
const { getDescendantDepartmentIds } = require("../utils/departmentTree");
const {
  Issue,
  IssueUserAssignment,
  IssuePriority,
  IssueCategory,
  IssueEscalation,
  IssueResolution,
  User,
  Department,
  Structure,
  Attachment,
  IssueAttachment,
  IssueEscalationAttachment,
  IssueResolutionAttachment,
  IssueActivityLog,
  sequelize,
} = require("../models");
const { logIssueActivity } = require("./issueActivityLogService");
const {
  generateUniqueTicketNumber,
  MAX_TICKET_GENERATION_ATTEMPTS,
} = require("../utils/issueTicketNumber");
const {
  linkIssueAttachments,
  linkEscalationAttachments,
  linkResolutionAttachments,
} = require("./issueAttachmentService");
const {
  buildPrioritySnapshot,
  calculateSlaDueAt,
  calculateUpwardTarget,
  validateDownwardTarget,
  simulateEscalationPath,
  TERMINAL_STATUSES,
} = require("../utils/issueEscalationEngine");
const { addHoursUtc, parseFilterDateStart, parseFilterDateEnd } = require("../utils/datetime");
const {
  fireNotifyIssueCreated,
  fireNotifyIssueEscalated,
  fireNotifyIssueAssigned,
  fireNotifyIssueAssignedToUser,
  fireNotifyIssueUserUnassigned,
  fireNotifyIssueResolved,
  fireNotifyIssueClosed,
  fireNotifyIssueReopened,
} = require("./issueNotificationService");
const {
  assertCanMark,
  assertMarkedByActor,
  markClearPayload,
} = require("../utils/issueMarkHelpers");
const { mergeIssueListQuery } = require("../utils/issueListAccess");

const ISSUE_INCLUDES = [
  { model: IssuePriority, as: "priority" },
  { model: IssueCategory, as: "category" },
  { model: Structure, as: "structure", attributes: ["structure_id", "name"] },
  { model: Structure, as: "currentStructure", attributes: ["structure_id", "name"] },
  { model: Department, as: "originDepartment", attributes: ["department_id", "name"] },
  { model: Department, as: "currentDepartment", attributes: ["department_id", "name"] },
  {
    model: User,
    as: "raisedBy",
    attributes: ["user_id", "full_name", "email"],
  },
  {
    model: User,
    as: "markedBy",
    attributes: ["user_id", "full_name", "email"],
  },
  {
    model: IssueUserAssignment,
    as: "userAssignments",
    include: [
      {
        model: User,
        as: "user",
        attributes: ["user_id", "full_name", "email", "department_id"],
      },
    ],
  },
  {
    model: IssueAttachment,
    as: "attachments",
    include: [{ model: Attachment, as: "attachment" }],
  },
];

function serializeIssue(issue) {
  if (!issue) return issue;
  const plain = issue.get ? issue.get({ plain: true }) : { ...issue };
  const assignees = (plain.userAssignments || [])
    .map((row) => row.user)
    .filter(Boolean)
    .map((u) => ({
      user_id: u.user_id,
      full_name: u.full_name,
      email: u.email,
      department_id: u.department_id,
    }));
  plain.assignedUsers = assignees;
  plain.assignedTo = assignees[0] || null;
  plain.assigned_to_user_id = assignees[0]?.user_id || plain.assigned_to_user_id || null;
  return plain;
}

async function syncLegacyAssignedToUserId(issueId, transaction) {
  const rows = await IssueUserAssignment.findAll({
    where: { issue_id: issueId },
    attributes: ["user_id"],
    order: [["created_at", "ASC"]],
    transaction,
  });
  await Issue.update(
    { assigned_to_user_id: rows[0]?.user_id || null },
    { where: { issue_id: issueId }, transaction }
  );
}

async function getAssignedUserIds(issueId, transaction) {
  const rows = await IssueUserAssignment.findAll({
    where: { issue_id: issueId },
    attributes: ["user_id"],
    transaction,
  });
  return rows.map((r) => r.user_id);
}

async function getIssueOrThrow(issueId, transaction, { allowGroup = false } = {}) {
  const issue = await Issue.findByPk(issueId, {
    transaction,
    lock: transaction?.LOCK?.UPDATE,
  });
  if (!issue) {
    const err = new Error("Issue not found.");
    err.status = 404;
    throw err;
  }
  if (issue.is_group_complaint && !allowGroup) {
    const err = new Error("Issue not found.");
    err.status = 404;
    throw err;
  }
  return issue;
}

async function assertUserCanRaise(user, structureId, departmentId) {
  if (user.structure_id !== structureId) {
    const err = new Error("You can only raise issues in your own structure.");
    err.status = 403;
    throw err;
  }
  if (!user.department_id || user.department_id !== departmentId) {
    const err = new Error("You can only raise issues from your assigned department.");
    err.status = 403;
    throw err;
  }
}

async function loadPriority(priorityId, transaction) {
  if (!priorityId) return null;
  const priority = await IssuePriority.findOne({
    where: { priority_id: priorityId, is_active: true },
    transaction,
  });
  if (!priority) {
    const err = new Error("Priority not found or inactive.");
    err.status = 400;
    throw err;
  }
  return priority;
}

async function loadIssueCategory(categoryId, transaction) {
  const category = await IssueCategory.findOne({
    where: { issue_category_id: categoryId, is_active: true },
    transaction,
  });
  if (!category) {
    const err = new Error("Issue category not found or inactive.");
    err.status = 400;
    throw err;
  }
  return category;
}

async function ticketNumberExists(ticketNumber, transaction) {
  const existing = await Issue.findOne({
    where: { ticket_number: ticketNumber },
    attributes: ["issue_id"],
    transaction,
  });
  return Boolean(existing);
}

async function allocateUniqueTicketNumber(transaction) {
  return generateUniqueTicketNumber({
    existsChecker: (ticketNumber) => ticketNumberExists(ticketNumber, transaction),
  });
}

async function resolveActorForIssue(user) {
  if (user.structure_id && user.department_id) return user;

  const dbUser = await User.findByPk(user.user_id, {
    attributes: ["user_id", "structure_id", "department_id"],
  });
  if (!dbUser) return user;

  return {
    ...user,
    structure_id: dbUser.structure_id ?? user.structure_id,
    department_id: dbUser.department_id ?? user.department_id,
  };
}

async function createIssue(user, payload, options = {}) {
  const t = await sequelize.transaction();
  try {
    const isGroupComplaint = Boolean(options.isGroupComplaint);
    if (payload?.is_group_complaint && !isGroupComplaint) {
      const err = new Error(
        "Group complaints must be created through the group complaint API."
      );
      err.status = 400;
      throw err;
    }

    const {
      customer_full_name,
      customer_phone_number,
      issue_category_id,
      reason,
      priority_id,
      attachment_ids = [],
    } = payload;

    const actor = await resolveActorForIssue(user);
    const structureId = actor.structure_id;
    const departmentId = actor.department_id;

    if (!structureId) {
      const err = new Error("You must belong to a structure before raising an issue.");
      err.status = 403;
      throw err;
    }
    if (!departmentId) {
      const err = new Error(
        "You must be assigned to a department before raising an issue. Ask an administrator to assign your department."
      );
      err.status = 403;
      throw err;
    }

    await assertUserCanRaise(actor, structureId, departmentId);

    const category = await loadIssueCategory(issue_category_id, t);
    const effectivePriorityId = isGroupComplaint ? null : priority_id;
    const priority = await loadPriority(effectivePriorityId, t);
    const snapshot = isGroupComplaint ? null : buildPrioritySnapshot(priority);
    const slaDue = isGroupComplaint ? null : calculateSlaDueAt(priority);
    const [currentStructure, currentDepartment] = await Promise.all([
      Structure.findByPk(structureId, {
        attributes: ["structure_id", "name"],
        transaction: t,
      }),
      Department.findByPk(departmentId, {
        attributes: ["department_id", "name"],
        transaction: t,
      }),
    ]);
    const roleName =
      Array.isArray(actor.roles) && actor.roles.length ? actor.roles.join(", ") : null;

    let issue;
    let ticketNumber;
    const issuePayloadBase = {
      customer_full_name,
      customer_phone_number,
      issue_category_id: category.issue_category_id,
      reason,
      description: null,
      requested_action: null,
      structure_id: structureId,
      department_id: departmentId,
      raised_by_user_id: actor.user_id,
      submitted_by_full_name: actor.full_name || null,
      submitted_by_sector_name: currentStructure?.name || null,
      submitted_by_department_name: currentDepartment?.name || null,
      submitted_by_role_name: roleName,
      submitted_at: new Date(),
      current_assigned_department_id: departmentId,
      current_assigned_structure_id: structureId,
      priority_id: priority?.priority_id || null,
      status: "OPEN",
      sla_due_at: slaDue,
      escalation_rule_snapshot: snapshot,
    };

    for (let attempt = 0; attempt < MAX_TICKET_GENERATION_ATTEMPTS; attempt++) {
      ticketNumber = await allocateUniqueTicketNumber(t);
      const issueTitle = `${ticketNumber} - ${reason}`.slice(0, 500);
      try {
        issue = await Issue.create(
          {
            ...issuePayloadBase,
            issue_id: uuidv4(),
            ticket_number: ticketNumber,
            title: issueTitle,
            is_group_complaint: isGroupComplaint,
          },
          { transaction: t }
        );
        break;
      } catch (error) {
        if (error instanceof UniqueConstraintError && attempt < MAX_TICKET_GENERATION_ATTEMPTS - 1) {
          continue;
        }
        throw error;
      }
    }

    if (!issue) {
      const err = new Error("Failed to generate a unique ticket number. Please try again.");
      err.status = 500;
      throw err;
    }

    await linkIssueAttachments(issue.issue_id, attachment_ids, actor.user_id, t);

    await logIssueActivity(
      {
        issue_id: issue.issue_id,
        action: isGroupComplaint ? "GROUP_CREATED" : "CREATED",
        actor_user_id: actor.user_id,
        to_department_id: departmentId,
        to_structure_id: structureId,
        new_status: "OPEN",
        note: "Issue created",
        metadata: {
          priority_id: priority?.priority_id,
          ticket_number: ticketNumber,
          issue_category_id: category.issue_category_id,
          customer_full_name,
          customer_phone_number,
          submitted_by_full_name: actor.full_name || null,
          submitted_by_user_id: actor.user_id,
          submitted_by_sector_name: currentStructure?.name || null,
          submitted_by_department_name: currentDepartment?.name || null,
          submitted_by_role_name: roleName,
        },
      },
      t
    );

    await t.commit();
    fireNotifyIssueCreated(issue.issue_id, actor.user_id);
    return getIssueById(issue.issue_id);
  } catch (error) {
    await t.rollback();
    throw error;
  }
}

async function getIssueById(issueId) {
  const row = await Issue.findByPk(issueId, {
    include: [
      ...ISSUE_INCLUDES,
      {
        model: IssueEscalation,
        as: "escalations",
        include: [
          { model: User, as: "escalatedBy", attributes: ["user_id", "full_name"] },
          { model: Department, as: "fromDepartment", attributes: ["department_id", "name"] },
          { model: Department, as: "toDepartment", attributes: ["department_id", "name"] },
          {
            model: IssueEscalationAttachment,
            as: "attachments",
            include: [{ model: Attachment, as: "attachment" }],
          },
        ],
        order: [["created_at", "ASC"]],
      },
      {
        model: IssueResolution,
        as: "resolutions",
        include: [
          { model: User, as: "resolvedBy", attributes: ["user_id", "full_name"] },
          {
            model: IssueResolutionAttachment,
            as: "attachments",
            include: [{ model: Attachment, as: "attachment" }],
          },
        ],
        order: [["resolved_at", "DESC"]],
      },
      {
        model: IssueActivityLog,
        as: "activityLogs",
        include: [{ model: User, as: "actor", attributes: ["user_id", "full_name"] }],
        order: [["created_at", "ASC"]],
      },
    ],
  });
  return serializeIssue(row);
}

async function markIssue(issueId, user) {
  const t = await sequelize.transaction();
  try {
    const actor = await resolveActorForIssue(user);
    const issue = await getIssueOrThrow(issueId, t);
    assertCanMark(issue, actor.user_id);

    if (issue.marked_by_user_id === actor.user_id && issue.status === "PENDING") {
      await t.commit();
      return getIssueById(issueId);
    }

    const prevStatus = issue.status;
    await issue.update(
      {
        marked_by_user_id: actor.user_id,
        marked_at: new Date(),
        status_before_mark: prevStatus,
        status: "PENDING",
      },
      { transaction: t }
    );

    await logIssueActivity(
      {
        issue_id: issue.issue_id,
        action: "MARKED",
        actor_user_id: actor.user_id,
        previous_status: prevStatus,
        new_status: "PENDING",
        note: "Issue marked for handling",
      },
      t
    );

    await t.commit();
    return getIssueById(issueId);
  } catch (error) {
    await t.rollback();
    throw error;
  }
}

async function releaseIssue(issueId, user, { note } = {}) {
  const t = await sequelize.transaction();
  try {
    const actor = await resolveActorForIssue(user);
    const issue = await getIssueOrThrow(issueId, t);

    if (!issue.marked_by_user_id) {
      const err = new Error("Issue is not marked.");
      err.status = 400;
      throw err;
    }
    if (issue.marked_by_user_id !== actor.user_id) {
      const err = new Error("Only the user who marked this issue can release it.");
      err.status = 403;
      throw err;
    }

    const prevStatus = issue.status;
    const restoreStatus = issue.status_before_mark || "OPEN";

    await issue.update(
      {
        ...markClearPayload(),
        status: restoreStatus,
      },
      { transaction: t }
    );

    await logIssueActivity(
      {
        issue_id: issue.issue_id,
        action: "RELEASED",
        actor_user_id: actor.user_id,
        previous_status: prevStatus,
        new_status: restoreStatus,
        note: note || "Issue released",
      },
      t
    );

    await t.commit();
    return getIssueById(issueId);
  } catch (error) {
    await t.rollback();
    throw error;
  }
}

async function escalateIssueUp(
  issueId,
  user,
  {
    escalation_reason,
    note,
    attachment_ids = [],
    is_automatic = false,
    skipMarkCheck = false,
  }
) {
  const t = await sequelize.transaction();
  try {
    const issue = await getIssueOrThrow(issueId, t);
    if (!skipMarkCheck) {
      assertMarkedByActor(issue, user.user_id, { isAutomatic });
    }
    if (TERMINAL_STATUSES.includes(issue.status)) {
      const err = new Error("Cannot escalate a resolved or closed issue.");
      err.status = 400;
      throw err;
    }

    const snapshot = issue.escalation_rule_snapshot;
    const target = await calculateUpwardTarget(issue, snapshot);
    if (!target?.to_structure_id) {
      const err = new Error("No further escalation path available.");
      err.status = 400;
      throw err;
    }

    const prevStatus = issue.status;
    const escalation = await IssueEscalation.create(
      {
        escalation_id: uuidv4(),
        issue_id: issue.issue_id,
        from_structure_id: issue.current_assigned_structure_id,
        to_structure_id: target.to_structure_id,
        from_department_id: issue.current_assigned_department_id,
        to_department_id: target.to_department_id,
        escalated_by: user.user_id,
        escalation_reason,
        note,
        direction: is_automatic ? "AUTO" : "UP",
        is_automatic,
        rule_snapshot: snapshot,
      },
      { transaction: t }
    );

    await linkEscalationAttachments(
      escalation.escalation_id,
      attachment_ids,
      user.user_id,
      t
    );

    await issue.update(
      {
        current_assigned_structure_id: target.to_structure_id,
        current_assigned_department_id: target.to_department_id,
        status: "ESCALATED",
        last_escalated_at: new Date(),
        ...markClearPayload(),
      },
      { transaction: t }
    );

    await logIssueActivity(
      {
        issue_id: issue.issue_id,
        action: "ESCALATED",
        actor_user_id: user.user_id,
        from_department_id: escalation.from_department_id,
        to_department_id: escalation.to_department_id,
        from_structure_id: escalation.from_structure_id,
        to_structure_id: escalation.to_structure_id,
        previous_status: prevStatus,
        new_status: "ESCALATED",
        note,
        metadata: { escalation_id: escalation.escalation_id, direction: is_automatic ? "AUTO" : "UP" },
        is_automatic,
      },
      t
    );

    await t.commit();
    fireNotifyIssueEscalated(issueId, {
      isAutomatic,
      actorUserId: user.user_id,
    });
    return getIssueById(issueId);
  } catch (error) {
    await t.rollback();
    throw error;
  }
}

async function assignIssueDown(issueId, user, { to_department_id, note }) {
  const t = await sequelize.transaction();
  try {
    const issue = await getIssueOrThrow(issueId, t);
    assertMarkedByActor(issue, user.user_id);
    if (TERMINAL_STATUSES.includes(issue.status)) {
      const err = new Error("Cannot assign a resolved or closed issue.");
      err.status = 400;
      throw err;
    }

    await validateDownwardTarget(
      issue.current_assigned_department_id,
      to_department_id,
      issue.current_assigned_structure_id
    );

    const prevStatus = issue.status;
    const fromDepartmentId = issue.current_assigned_department_id;
    await issue.update(
      {
        current_assigned_department_id: to_department_id,
        status: "ASSIGNED",
        ...markClearPayload(),
      },
      { transaction: t }
    );

    await logIssueActivity(
      {
        issue_id: issue.issue_id,
        action: "ASSIGNED",
        actor_user_id: user.user_id,
        from_department_id: fromDepartmentId,
        to_department_id,
        from_structure_id: issue.current_assigned_structure_id,
        to_structure_id: issue.current_assigned_structure_id,
        previous_status: prevStatus,
        new_status: "ASSIGNED",
        note,
      },
      t
    );

    await t.commit();
    fireNotifyIssueAssigned(issueId, {
      toDepartmentId: to_department_id,
      actorUserId: user.user_id,
    });
    return getIssueById(issueId);
  } catch (error) {
    await t.rollback();
    throw error;
  }
}

async function validateUserInDepartmentHierarchy(userId, rootDepartmentId, structureId) {
  const targetUser = await User.findOne({
    where: {
      user_id: userId,
      structure_id: structureId,
      is_active: true,
    },
    attributes: ["user_id", "department_id", "full_name"],
  });
  if (!targetUser) {
    const err = new Error("User not found in this structure.");
    err.status = 400;
    throw err;
  }
  const allowedDeptIds = await getDescendantDepartmentIds(
    rootDepartmentId,
    structureId
  );
  if (!allowedDeptIds.includes(targetUser.department_id)) {
    const err = new Error(
      "User must belong to the current department or a child department."
    );
    err.status = 400;
    throw err;
  }
  return targetUser;
}

async function countUserOpenAssignments(userId) {
  return Issue.count({
    include: [
      {
        model: IssueUserAssignment,
        as: "userAssignments",
        where: { user_id: userId },
        required: true,
        attributes: [],
      },
    ],
    where: {
      status: { [Op.notIn]: TERMINAL_STATUSES },
    },
    distinct: true,
  });
}

function buildDepartmentPathMap(departments) {
  const byId = new Map(departments.map((d) => [d.department_id, d]));
  const pathFor = (deptId) => {
    const parts = [];
    let cur = byId.get(deptId);
    const guard = new Set();
    while (cur && !guard.has(cur.department_id)) {
      guard.add(cur.department_id);
      parts.unshift(cur.name);
      cur = cur.parent_id ? byId.get(cur.parent_id) : null;
    }
    return parts.join(" › ");
  };
  return pathFor;
}

async function getAssignmentOptions(issueId) {
  const issue = await getIssueById(issueId);
  if (!issue) {
    const err = new Error("Issue not found.");
    err.status = 404;
    throw err;
  }

  const structureId = issue.current_assigned_structure_id;
  const currentDepartmentId = issue.current_assigned_department_id;

  const allDepartments = await Department.findAll({
    where: { structure_id: structureId, is_active: true },
    attributes: ["department_id", "parent_id", "name", "level"],
    order: [
      ["level", "ASC"],
      ["name", "ASC"],
    ],
  });

  const pathFor = buildDepartmentPathMap(allDepartments);
  const descendantIds = new Set(
    await getDescendantDepartmentIds(currentDepartmentId, structureId)
  );
  descendantIds.delete(currentDepartmentId);

  const childDepartments = allDepartments
    .filter((d) => descendantIds.has(d.department_id))
    .map((d) => ({
      department_id: d.department_id,
      name: d.name,
      parent_id: d.parent_id,
      level: d.level,
      path: pathFor(d.department_id),
      is_current_assignment:
        issue.current_assigned_department_id === d.department_id,
    }));

  const scopeDeptIds = await getDescendantDepartmentIds(
    currentDepartmentId,
    structureId
  );

  const users = await User.findAll({
    where: {
      structure_id: structureId,
      department_id: { [Op.in]: scopeDeptIds },
      is_active: true,
    },
    attributes: ["user_id", "full_name", "email", "department_id"],
    include: [
      {
        model: Department,
        as: "department",
        attributes: ["department_id", "name"],
      },
    ],
    order: [["full_name", "ASC"]],
  });

  const workloadByUser = await Promise.all(
    users.map(async (u) => ({
      user_id: u.user_id,
      open_task_count: await countUserOpenAssignments(u.user_id),
    }))
  );
  const workloadMap = new Map(
    workloadByUser.map((w) => [w.user_id, w.open_task_count])
  );

  const assignedUserIds = new Set(await getAssignedUserIds(issue.issue_id));

  const usersPayload = users.map((u) => ({
    user_id: u.user_id,
    full_name: u.full_name,
    email: u.email,
    job_title: null,
    department_id: u.department_id,
    department_name: u.department?.name || null,
    open_task_count: workloadMap.get(u.user_id) ?? 0,
    is_assigned: assignedUserIds.has(u.user_id),
  }));

  const usersByDepartment = scopeDeptIds
    .map((deptId) => {
      const dept = allDepartments.find((d) => d.department_id === deptId);
      const deptUsers = usersPayload.filter((u) => u.department_id === deptId);
      if (!deptUsers.length) return null;
      return {
        department_id: deptId,
        department_name: dept?.name || "Department",
        path: pathFor(deptId),
        users: deptUsers,
      };
    })
    .filter(Boolean);

  const currentDept = allDepartments.find(
    (d) => d.department_id === issue.current_assigned_department_id
  );

  return {
    current: {
      department_id: issue.current_assigned_department_id,
      department_name: currentDept?.name || issue.currentDepartment?.name,
      department_path: currentDept ? pathFor(currentDept.department_id) : null,
      can_remove_department: Boolean(currentDept?.parent_id),
      assigned_to_user_id: issue.assigned_to_user_id,
      assigned_users: issue.assignedUsers || [],
      assigned_to: issue.assignedTo || null,
    },
    departments: childDepartments,
    users: usersPayload,
    users_by_department: usersByDepartment,
  };
}

async function assignIssueToUser(issueId, user, { to_user_id, note }) {
  const t = await sequelize.transaction();
  try {
    const issue = await getIssueOrThrow(issueId, t);
    assertMarkedByActor(issue, user.user_id);
    if (TERMINAL_STATUSES.includes(issue.status)) {
      const err = new Error("Cannot assign a resolved or closed issue.");
      err.status = 400;
      throw err;
    }

    const targetUser = await validateUserInDepartmentHierarchy(
      to_user_id,
      issue.current_assigned_department_id,
      issue.current_assigned_structure_id
    );

    const existing = await IssueUserAssignment.findOne({
      where: { issue_id: issue.issue_id, user_id: targetUser.user_id },
      transaction: t,
    });
    if (existing) {
      const err = new Error("User is already assigned to this issue.");
      err.status = 400;
      throw err;
    }

    const prevStatus = issue.status;

    await IssueUserAssignment.create(
      {
        issue_user_assignment_id: uuidv4(),
        issue_id: issue.issue_id,
        user_id: targetUser.user_id,
        assigned_by: user.user_id,
        note: note || null,
      },
      { transaction: t }
    );

    await issue.update(
      {
        status: "ASSIGNED",
        ...markClearPayload(),
      },
      { transaction: t }
    );

    await syncLegacyAssignedToUserId(issue.issue_id, t);

    await logIssueActivity(
      {
        issue_id: issue.issue_id,
        action: "ASSIGNED_TO_USER",
        actor_user_id: user.user_id,
        from_department_id: issue.current_assigned_department_id,
        to_department_id: issue.current_assigned_department_id,
        from_structure_id: issue.current_assigned_structure_id,
        to_structure_id: issue.current_assigned_structure_id,
        previous_status: prevStatus,
        new_status: "ASSIGNED",
        note,
        metadata: {
          assignment_type: "user",
          to_user_id: targetUser.user_id,
          to_user_name: targetUser.full_name,
        },
      },
      t
    );

    await t.commit();
    fireNotifyIssueAssignedToUser(issueId, {
      toUserId: targetUser.user_id,
      actorUserId: user.user_id,
      previousUserId: null,
    });
    return getIssueById(issueId);
  } catch (error) {
    await t.rollback();
    throw error;
  }
}

async function unassignIssueUser(issueId, user, { to_user_id, note } = {}) {
  const t = await sequelize.transaction();
  try {
    const issue = await getIssueOrThrow(issueId, t);
    assertMarkedByActor(issue, user.user_id);
    if (!to_user_id) {
      const err = new Error("to_user_id is required to remove a user assignment.");
      err.status = 400;
      throw err;
    }

    const row = await IssueUserAssignment.findOne({
      where: { issue_id: issue.issue_id, user_id: to_user_id },
      transaction: t,
    });
    if (!row) {
      const err = new Error("This user is not assigned to the issue.");
      err.status = 400;
      throw err;
    }

    const prevStatus = issue.status;
    const removedUserId = to_user_id;

    await row.destroy({ transaction: t });
    await syncLegacyAssignedToUserId(issue.issue_id, t);

    const remaining = await getAssignedUserIds(issue.issue_id, t);
    const nextStatus =
      prevStatus === "PENDING"
        ? issue.status_before_mark || "ASSIGNED"
        : prevStatus;

    await issue.update(
      {
        status: nextStatus,
        ...markClearPayload(),
      },
      { transaction: t }
    );

    await logIssueActivity(
      {
        issue_id: issue.issue_id,
        action: "USER_UNASSIGNED",
        actor_user_id: user.user_id,
        previous_status: prevStatus,
        new_status: nextStatus,
        note,
        metadata: {
          removed_user_id: removedUserId,
          remaining_assignee_count: remaining.length,
        },
      },
      t
    );

    await t.commit();
    fireNotifyIssueUserUnassigned(issueId, {
      removedUserId,
      actorUserId: user.user_id,
    });
    return getIssueById(issueId);
  } catch (error) {
    await t.rollback();
    throw error;
  }
}

async function unassignIssueDepartment(issueId, user, { note } = {}) {
  const t = await sequelize.transaction();
  try {
    const issue = await getIssueOrThrow(issueId, t);
    assertMarkedByActor(issue, user.user_id);
    if (TERMINAL_STATUSES.includes(issue.status)) {
      const err = new Error("Cannot change assignment on a resolved or closed issue.");
      err.status = 400;
      throw err;
    }

    const currentDept = await Department.findByPk(
      issue.current_assigned_department_id,
      { attributes: ["department_id", "parent_id", "structure_id"] }
    );
    if (!currentDept?.parent_id) {
      const err = new Error(
        "Cannot remove department assignment — issue is already at the top department."
      );
      err.status = 400;
      throw err;
    }

    const parentDept = await Department.findByPk(currentDept.parent_id, {
      attributes: ["department_id", "name"],
    });
    if (!parentDept) {
      const err = new Error("Parent department not found.");
      err.status = 400;
      throw err;
    }

    const prevStatus = issue.status;
    const fromDepartmentId = issue.current_assigned_department_id;

    await issue.update(
      {
        current_assigned_department_id: parentDept.department_id,
        status: "ASSIGNED",
        ...markClearPayload(),
      },
      { transaction: t }
    );

    await logIssueActivity(
      {
        issue_id: issue.issue_id,
        action: "DEPARTMENT_UNASSIGNED",
        actor_user_id: user.user_id,
        from_department_id: fromDepartmentId,
        to_department_id: parentDept.department_id,
        from_structure_id: issue.current_assigned_structure_id,
        to_structure_id: issue.current_assigned_structure_id,
        previous_status: prevStatus,
        new_status: "ASSIGNED",
        note,
        metadata: { assignment_type: "department" },
      },
      t
    );

    await t.commit();
    fireNotifyIssueAssigned(issueId, {
      toDepartmentId: parentDept.department_id,
      actorUserId: user.user_id,
    });
    return getIssueById(issueId);
  } catch (error) {
    await t.rollback();
    throw error;
  }
}

async function resolveIssue(issueId, user, { action_taken, note, attachment_ids = [] }) {
  const t = await sequelize.transaction();
  try {
    const issue = await getIssueOrThrow(issueId, t);
    assertMarkedByActor(issue, user.user_id);
    if (issue.status === "CLOSED") {
      const err = new Error("Issue is already closed.");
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
        metadata: { resolution_id: resolution.resolution_id },
      },
      t
    );

    await t.commit();
    fireNotifyIssueResolved(issueId, { actorUserId: user.user_id });
    return getIssueById(issueId);
  } catch (error) {
    await t.rollback();
    throw error;
  }
}

async function closeIssue(issueId, user, { note }) {
  const t = await sequelize.transaction();
  try {
    const issue = await getIssueOrThrow(issueId, t);
    if (issue.raised_by_user_id !== user.user_id) {
      const err = new Error("Only the issue creator can close the issue.");
      err.status = 403;
      throw err;
    }
    if (issue.status !== "RESOLVED") {
      const err = new Error("Issue must be resolved before it can be closed.");
      err.status = 400;
      throw err;
    }

    const prevStatus = issue.status;
    await issue.update(
      {
        status: "CLOSED",
        closed_at: new Date(),
        closed_by: user.user_id,
      },
      { transaction: t }
    );

    await logIssueActivity(
      {
        issue_id: issue.issue_id,
        action: "CLOSED",
        actor_user_id: user.user_id,
        previous_status: prevStatus,
        new_status: "CLOSED",
        note,
      },
      t
    );

    await t.commit();
    fireNotifyIssueClosed(issueId);
    return getIssueById(issueId);
  } catch (error) {
    await t.rollback();
    throw error;
  }
}

async function reopenIssue(issueId, user, { note, escalation_reason }) {
  const t = await sequelize.transaction();
  try {
    const issue = await Issue.findByPk(issueId, {
      transaction: t,
      lock: t?.LOCK?.UPDATE,
      include: [
        {
          model: IssueResolution,
          as: "resolutions",
          attributes: ["resolved_at"],
          separate: true,
          order: [["resolved_at", "DESC"]],
          limit: 1,
        },
      ],
    });
    if (!issue) {
      const err = new Error("Issue not found.");
      err.status = 404;
      throw err;
    }
    if (issue.raised_by_user_id !== user.user_id) {
      const err = new Error("Only the issue creator can reopen the issue.");
      err.status = 403;
      throw err;
    }
    if (!["RESOLVED", "CLOSED"].includes(issue.status)) {
      const err = new Error("Only resolved or closed issues can be reopened.");
      err.status = 400;
      throw err;
    }

    const { assertCanReopenByWindow } = require("../utils/issueReopenWindow");
    assertCanReopenByWindow(issue);

    const prevStatus = issue.status;
    await issue.update(
      {
        status: "REOPENED",
        closed_at: null,
        closed_by: null,
        ...markClearPayload(),
      },
      { transaction: t }
    );

    await logIssueActivity(
      {
        issue_id: issue.issue_id,
        action: "REOPENED",
        actor_user_id: user.user_id,
        previous_status: prevStatus,
        new_status: "REOPENED",
        note,
      },
      t
    );

    await t.commit();
    fireNotifyIssueReopened(issueId, { actorUserId: user.user_id });

    if (escalation_reason) {
      return escalateIssueUp(issueId, user, {
        escalation_reason,
        note: note || "Reopened and escalated",
        skipMarkCheck: true,
      });
    }
    return getIssueById(issueId);
  } catch (error) {
    await t.rollback();
    throw error;
  }
}

async function runAutoEscalations() {
  const now = new Date();
  const issues = await Issue.findAll({
    where: {
      status: { [Op.in]: ["OPEN", "IN_PROGRESS", "ASSIGNED", "ESCALATED", "REOPENED"] },
      marked_by_user_id: null,
    },
    include: [{ model: IssuePriority, as: "priority" }],
  });

  let count = 0;
  for (const issue of issues) {
    if (issue.status === "PENDING") continue;
    const snapshot = issue.escalation_rule_snapshot;
    if (!snapshot?.auto_escalate_enabled) continue;

    const hours = snapshot.auto_escalate_after_hours;
    if (!hours) continue;

    const reference = issue.last_escalated_at || issue.created_at;
    const due = addHoursUtc(new Date(reference), Number(hours));
    if (due > now) continue;

    const slaBreached = issue.sla_due_at && issue.sla_due_at <= now;
    if (!slaBreached && due > now) continue;

    try {
      const systemUser = { user_id: issue.raised_by_user_id };
      await escalateIssueUp(issue.issue_id, systemUser, {
        escalation_reason: "Automatic escalation (SLA / timer)",
        note: "Triggered by auto-escalation engine",
        is_automatic: true,
      });
      count += 1;
    } catch (e) {
      console.error(`[AutoEscalation] issue ${issue.issue_id}:`, e.message);
    }
  }
  return count;
}

async function resolveStructureIdList(structureId, includeChildren = "true") {
  if (!structureId) return [];
  return includeChildren === "false"
    ? [structureId]
    : await getDescendantStructureIds(structureId);
}

async function buildIssueListWhereFromQuery(query = {}) {
  const {
    structure_id,
    include_children = "true",
    structure_scope,
    department_id,
    status,
    priority_id,
    raised_by_user_id,
    assigned_to_user_id,
    current_assigned_department_id,
    current_assigned_department_scope,
    current_assigned_structure_id,
  } = query;

  const where = {};
  if (structure_id) {
    const scope = structure_scope || "origin";
    const structureIds = await resolveStructureIdList(structure_id, include_children);

    if (scope === "tree") {
      where[Op.or] = [
        { structure_id: { [Op.in]: structureIds } },
        { current_assigned_structure_id: { [Op.in]: structureIds } },
      ];
    } else if (scope === "assigned") {
      where.current_assigned_structure_id =
        structureIds.length === 1
          ? structureIds[0]
          : { [Op.in]: structureIds };
    } else {
      where.structure_id =
        structureIds.length === 1 ? structureIds[0] : { [Op.in]: structureIds };
    }
  }
  if (department_id) where.department_id = department_id;
  if (status) where.status = status;
  if (priority_id) where.priority_id = priority_id;
  if (raised_by_user_id) where.raised_by_user_id = raised_by_user_id;
  if (assigned_to_user_id) {
    const assignmentRows = await IssueUserAssignment.findAll({
      where: { user_id: assigned_to_user_id },
      attributes: ["issue_id"],
    });
    const issueIds = assignmentRows.map((r) => r.issue_id);
    where.issue_id = issueIds.length ? { [Op.in]: issueIds } : { [Op.eq]: null };
  }
  if (current_assigned_department_id) {
    if (
      current_assigned_department_scope === "subtree" &&
      (structure_id || current_assigned_structure_id)
    ) {
      const scopeStructureId = structure_id || current_assigned_structure_id;
      const deptIds = await getDescendantDepartmentIds(
        current_assigned_department_id,
        scopeStructureId
      );
      where.current_assigned_department_id = {
        [Op.in]: deptIds.length ? deptIds : [current_assigned_department_id],
      };
    } else {
      where.current_assigned_department_id = current_assigned_department_id;
    }
  }
  if (current_assigned_structure_id) {
    where.current_assigned_structure_id = current_assigned_structure_id;
  }
  return where;
}

function emptyIssueDashboardStats() {
  return {
    total: 0,
    open: 0,
    escalated: 0,
    resolved: 0,
    pending_closure: 0,
    closed: 0,
    sla_breached: 0,
    by_status: [],
    by_priority: [],
    by_category: [],
    sla_breached_recent: [],
  };
}

async function listIssues(query, user = null) {
  const mergedQuery = user ? await mergeIssueListQuery(query, user) : query;

  if (mergedQuery.__denyAll) {
    const { parsePagination, buildMeta } = require("../utils/pagination");
    const { page: p, limit: l } = parsePagination({
      page: mergedQuery.page,
      limit: mergedQuery.limit,
    });
    return { data: [], meta: buildMeta(0, p, l) };
  }

  const {
    status,
    priority_id,
    search,
    page = 1,
    limit = 10,
  } = mergedQuery;

  const where = await buildIssueListWhereFromQuery(mergedQuery);
  where.is_group_complaint = false;

  const { parsePagination, buildMeta, buildSearchCondition, mergeWhere } = require("../utils/pagination");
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
    include: ISSUE_INCLUDES,
    order: [["created_at", "DESC"]],
    limit: l,
    offset,
    distinct: true,
  });

  return {
    data: rows.map((row) => serializeIssue(row)),
    meta: buildMeta(count, p, l),
  };
}

async function parseIssueStatsFilters(query = {}) {
  const {
    structure_id,
    include_children = "true",
    department_id,
    date_from,
    date_to,
  } = query;

  let structureIds = null;
  if (structure_id) {
    structureIds =
      include_children === "false"
        ? [structure_id]
        : await getDescendantStructureIds(structure_id);
  }

  return {
    structureIds,
    department_id: department_id || null,
    dateFrom: date_from ? parseFilterDateStart(date_from) : null,
    dateTo: date_to ? parseFilterDateEnd(date_to) : null,
  };
}

function buildIssueStatsWhere(filters = {}) {
  const where = { is_group_complaint: false };
  const andClauses = [];

  if (filters.structureIds?.length) {
    andClauses.push({
      [Op.or]: [
        { structure_id: { [Op.in]: filters.structureIds } },
        { current_assigned_structure_id: { [Op.in]: filters.structureIds } },
      ],
    });
  }

  if (filters.department_id) {
    where.current_assigned_department_id = filters.department_id;
  }

  if (filters.dateFrom || filters.dateTo) {
    where.created_at = {};
    if (filters.dateFrom) where.created_at[Op.gte] = filters.dateFrom;
    if (filters.dateTo) where.created_at[Op.lte] = filters.dateTo;
  }

  if (filters.status) where.status = filters.status;
  if (filters.category_id) where.issue_category_id = filters.category_id;
  if (filters.priority_id) where.priority_id = filters.priority_id;

  if (andClauses.length === 1) {
    return { ...where, ...andClauses[0] };
  }
  if (andClauses.length > 1) {
    return { ...where, [Op.and]: andClauses };
  }
  return where;
}

async function getDashboardStats(filters = {}) {
  const where =
    filters.where != null ? filters.where : buildIssueStatsWhere(filters);
  const now = new Date();
  const activeStatuses = ["OPEN", "IN_PROGRESS", "ASSIGNED", "REOPENED"];
  const slaWhere = {
    ...where,
    sla_due_at: { [Op.lte]: now },
    status: { [Op.notIn]: ["CLOSED", "RESOLVED"] },
  };

  const [
    total,
    open,
    escalated,
    resolved,
    pendingClosure,
    closed,
    slaBreached,
    byStatusRows,
    slaBreachedRecent,
  ] = await Promise.all([
    Issue.count({ where }),
    Issue.count({ where: { ...where, status: { [Op.in]: activeStatuses } } }),
    Issue.count({ where: { ...where, status: "ESCALATED" } }),
    Issue.count({ where: { ...where, status: "RESOLVED" } }),
    Issue.count({ where: { ...where, status: "RESOLVED" } }),
    Issue.count({ where: { ...where, status: "CLOSED" } }),
    Issue.count({ where: slaWhere }),
    Issue.findAll({
      attributes: ["status", [fn("COUNT", col("issue_id")), "count"]],
      where,
      group: ["status"],
      raw: true,
    }),
    Issue.findAll({
      where: slaWhere,
      attributes: ["issue_id", "ticket_number", "title", "sla_due_at", "status"],
      include: [
        {
          model: IssuePriority,
          as: "priority",
          attributes: ["priority_id", "name", "color", "code"],
        },
      ],
      order: [["sla_due_at", "ASC"]],
      limit: 8,
    }),
  ]);

  const priorityAgg = await Issue.findAll({
    where,
    attributes: ["priority_id"],
    include: [
      {
        model: IssuePriority,
        as: "priority",
        attributes: ["priority_id", "name", "color", "code"],
      },
    ],
  });

  const priorityMap = new Map();
  for (const row of priorityAgg) {
    const key = row.priority_id || "none";
    const existing = priorityMap.get(key) || {
      priority_id: row.priority_id,
      name: row.priority?.name || "Unprioritized",
      color: row.priority?.color || "#94a3b8",
      code: row.priority?.code || "—",
      count: 0,
    };
    existing.count += 1;
    priorityMap.set(key, existing);
  }

  const by_priority = [...priorityMap.values()].sort((a, b) => b.count - a.count);
  const by_status = byStatusRows.map((r) => ({
    status: r.status,
    count: Number(r.count),
  }));

  const categoryAgg = await Issue.findAll({
    where,
    attributes: ["issue_category_id"],
    include: [
      {
        model: IssueCategory,
        as: "category",
        attributes: ["issue_category_id", "name", "code"],
      },
    ],
  });

  const categoryMap = new Map();
  for (const row of categoryAgg) {
    const key = row.issue_category_id || "none";
    const existing = categoryMap.get(key) || {
      issue_category_id: row.issue_category_id,
      name: row.category?.name || "Uncategorized",
      code: row.category?.code || "—",
      count: 0,
    };
    existing.count += 1;
    categoryMap.set(key, existing);
  }

  const by_category = [...categoryMap.values()].sort((a, b) => b.count - a.count);

  return {
    total,
    open,
    escalated,
    resolved,
    pending_closure: pendingClosure,
    closed,
    sla_breached: slaBreached,
    by_status,
    by_priority,
    by_category,
    sla_breached_recent: slaBreachedRecent.map((i) => ({
      issue_id: i.issue_id,
      ticket_number: i.ticket_number,
      title: i.title,
      status: i.status,
      sla_due_at: i.sla_due_at,
      priority: i.priority
        ? {
            priority_id: i.priority.priority_id,
            name: i.priority.name,
            color: i.priority.color,
            code: i.priority.code,
          }
        : null,
    })),
  };
}

function mapPublicTrackStatus(status) {
  switch (status) {
    case "RESOLVED":
    case "CLOSED":
      return "resolved";
    case "IN_PROGRESS":
      return "in_progress";
    default:
      return "pending";
  }
}

function mapPublicTrackAttachments(rows = []) {
  return rows
    .filter((row) => row?.attachment)
    .map((row) => ({
      attachment_id: row.attachment.attachment_id,
      file_name: row.attachment.file_name,
      file_path: row.attachment.file_path,
      created_at: row.created_at,
    }));
}

function toPublicTrackPayload(issue) {
  const plain = issue.get ? issue.get({ plain: true }) : issue;
  const sector =
    plain.currentStructure?.name || plain.structure?.name || null;
  return {
    issue_id: plain.issue_id,
    ticket_number: plain.ticket_number,
    status: mapPublicTrackStatus(plain.status),
    workflow_status: plain.status,
    created_at: plain.submitted_at || plain.created_at,
    reason: plain.reason,
    customer_full_name: plain.customer_full_name,
    customer_phone_number: plain.customer_phone_number,
    category: plain.category ? { name: plain.category.name } : null,
    assigned_sector: sector ? { name: sector } : null,
    assigned_department: plain.currentDepartment
      ? { name: plain.currentDepartment.name }
      : null,
    priority: plain.priority
      ? {
          name: plain.priority.name,
          color: plain.priority.color,
        }
      : null,
    attachments: mapPublicTrackAttachments(plain.attachments),
    resolutions: (plain.resolutions || []).map((res) => ({
      resolution_id: res.resolution_id,
      summary: res.action_taken,
      note: res.note || null,
      resolved_at: res.resolved_at,
      resolver: res.resolvedBy
        ? { full_name: res.resolvedBy.full_name }
        : null,
      attachments: mapPublicTrackAttachments(res.attachments),
    })),
  };
}

async function getIssueByTicketNumber(ticketNumber) {
  const normalized = String(ticketNumber || "")
    .trim()
    .toUpperCase();
  if (!normalized) {
    const err = new Error("Ticket number is required.");
    err.status = 400;
    throw err;
  }

  const row = await Issue.findOne({
    where: { ticket_number: normalized },
    include: [
      { model: IssueCategory, as: "category", attributes: ["name"] },
      { model: Structure, as: "structure", attributes: ["name"] },
      {
        model: Structure,
        as: "currentStructure",
        attributes: ["name"],
      },
      {
        model: Department,
        as: "currentDepartment",
        attributes: ["name"],
      },
      {
        model: IssuePriority,
        as: "priority",
        attributes: ["name", "color", "code"],
      },
      {
        model: IssueAttachment,
        as: "attachments",
        include: [{ model: Attachment, as: "attachment" }],
      },
      {
        model: IssueResolution,
        as: "resolutions",
        include: [
          {
            model: User,
            as: "resolvedBy",
            attributes: ["user_id", "full_name"],
          },
          {
            model: IssueResolutionAttachment,
            as: "attachments",
            include: [{ model: Attachment, as: "attachment" }],
          },
        ],
        order: [["resolved_at", "DESC"]],
      },
    ],
  });

  if (!row) {
    const err = new Error("Complaint not found for this ticket number.");
    err.status = 404;
    throw err;
  }

  return toPublicTrackPayload(row);
}

module.exports = {
  ISSUE_INCLUDES,
  serializeIssue,
  getIssueOrThrow,
  createIssue,
  getIssueById,
  getIssueByTicketNumber,
  listIssues,
  markIssue,
  releaseIssue,
  escalateIssueUp,
  assignIssueDown,
  assignIssueToUser,
  unassignIssueUser,
  unassignIssueDepartment,
  getAssignmentOptions,
  resolveIssue,
  closeIssue,
  reopenIssue,
  runAutoEscalations,
  getDashboardStats,
  buildIssueListWhereFromQuery,
  emptyIssueDashboardStats,
  parseIssueStatsFilters,
  buildIssueStatsWhere,
  simulateEscalationPath,
};
