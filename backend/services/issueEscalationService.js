"use strict";

const { v4: uuidv4 } = require("uuid");
const { Op, fn, col } = require("sequelize");
const { getDescendantStructureIds } = require("../utils/structureTree");
const { getDescendantDepartmentIds } = require("../utils/departmentTree");
const {
  Issue,
  IssuePriority,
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
const {
  fireNotifyIssueCreated,
  fireNotifyIssueEscalated,
  fireNotifyIssueAssigned,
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
    model: IssueAttachment,
    as: "attachments",
    include: [{ model: Attachment, as: "attachment" }],
  },
];

async function getIssueOrThrow(issueId, transaction) {
  const issue = await Issue.findByPk(issueId, {
    transaction,
    lock: transaction?.LOCK?.UPDATE,
  });
  if (!issue) {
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

async function createIssue(user, payload) {
  const t = await sequelize.transaction();
  try {
    const {
      title,
      reason,
      description,
      requested_action,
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

    const priority = await loadPriority(priority_id, t);
    const snapshot = buildPrioritySnapshot(priority);
    const slaDue = calculateSlaDueAt(priority);

    const issue = await Issue.create(
      {
        issue_id: uuidv4(),
        title,
        reason,
        description,
        requested_action,
        structure_id: structureId,
        department_id: departmentId,
        raised_by_user_id: actor.user_id,
        current_assigned_department_id: departmentId,
        current_assigned_structure_id: structureId,
        priority_id: priority?.priority_id || null,
        status: "OPEN",
        sla_due_at: slaDue,
        escalation_rule_snapshot: snapshot,
      },
      { transaction: t }
    );

    await linkIssueAttachments(issue.issue_id, attachment_ids, actor.user_id, t);

    await logIssueActivity(
      {
        issue_id: issue.issue_id,
        action: "CREATED",
        actor_user_id: actor.user_id,
        to_department_id: departmentId,
        to_structure_id: structureId,
        new_status: "OPEN",
        note: "Issue created",
        metadata: { priority_id: priority?.priority_id },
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
  return Issue.findByPk(issueId, {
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
    const issue = await getIssueOrThrow(issueId, t);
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
    const due = new Date(reference);
    due.setHours(due.getHours() + Number(hours));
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
    structure_id,
    include_children = "true",
    structure_scope,
    department_id,
    status,
    priority_id,
    raised_by_user_id,
    current_assigned_department_id,
    current_assigned_department_scope,
    current_assigned_structure_id,
    search,
    page = 1,
    limit = 10,
  } = mergedQuery;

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

  const { parsePagination, buildMeta, buildSearchCondition, mergeWhere } = require("../utils/pagination");
  const { page: p, limit: l, offset } = parsePagination({ page, limit });
  const finalWhere = mergeWhere(
    where,
    buildSearchCondition(search, ["title", "reason", "description"], Op)
  );

  const { count, rows } = await Issue.findAndCountAll({
    where: finalWhere,
    include: ISSUE_INCLUDES,
    order: [["created_at", "DESC"]],
    limit: l,
    offset,
    distinct: true,
  });

  return { data: rows, meta: buildMeta(count, p, l) };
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
    dateFrom: date_from ? new Date(date_from) : null,
    dateTo: date_to ? new Date(date_to) : null,
  };
}

function buildIssueStatsWhere(filters = {}) {
  const where = {};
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

  if (andClauses.length === 1) {
    return { ...where, ...andClauses[0] };
  }
  if (andClauses.length > 1) {
    return { ...where, [Op.and]: andClauses };
  }
  return where;
}

async function getDashboardStats(filters = {}) {
  const where = buildIssueStatsWhere(filters);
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
      attributes: ["issue_id", "title", "sla_due_at", "status"],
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
    sla_breached_recent: slaBreachedRecent.map((i) => ({
      issue_id: i.issue_id,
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

module.exports = {
  createIssue,
  getIssueById,
  listIssues,
  markIssue,
  releaseIssue,
  escalateIssueUp,
  assignIssueDown,
  resolveIssue,
  closeIssue,
  reopenIssue,
  runAutoEscalations,
  getDashboardStats,
  parseIssueStatsFilters,
  buildIssueStatsWhere,
  simulateEscalationPath,
};
