"use strict";

/**
 * Demo issues across multiple departments — every issue status represented per department.
 *
 * - Creates demo structures/departments/users when none exist (fresh DB friendly).
 * - One issue per status (8) for each active department.
 * - Includes resolutions, user assignments, mark/pending, and activity logs.
 *
 * Marker: description starts with `SEED:demo-issues|`
 * Run after: seed-permissions, seed-issue-priorities, seed-issue-categories,
 * optionally seed-department-sector-users.
 */

const { v4: uuidv4 } = require("uuid");
const bcrypt = require("bcrypt");
const { QueryTypes } = require("sequelize");
const { resolvePermissionIds, grantGroupPermissions } = require("../utils/seedHelpers");
const { generateUniqueTicketNumber } = require("../utils/issueTicketNumber");

const SEED_MARKER = "SEED:demo-issues|";
const STRUCT_NAME_PREFIX = "[Demo Issues] ";
const USER_EMAIL_DOMAIN = "demo-issues.local";
const ADMIN_USER_ID = "00000000-0000-4000-8000-000000000001";

const ALL_STATUSES = [
  "OPEN",
  "IN_PROGRESS",
  "ASSIGNED",
  "ESCALATED",
  "RESOLVED",
  "REOPENED",
  "CLOSED",
  "PENDING",
];

const STATUS_LABELS = {
  OPEN: "Newly reported",
  IN_PROGRESS: "Being worked",
  ASSIGNED: "Assigned to staff",
  ESCALATED: "Escalated upstream",
  RESOLVED: "Resolved pending close",
  REOPENED: "Reopened by reporter",
  CLOSED: "Closed",
  PENDING: "Marked in progress (locked)",
};

const PRIORITY_CODES = ["LOW", "MEDIUM", "HIGH", "CRITICAL", "EMERGENCY"];

const DEMO_SECTORS = [
  { name: "Northern Sector", departments: ["Operations", "Finance", "Land Registry"] },
  { name: "Southern Sector", departments: ["Customer Service", "Survey Unit", "Records"] },
  { name: "Central Sector", departments: ["IT Support", "Legal Affairs", "Planning"] },
];

const ISSUE_HANDLER_PERMISSIONS = [
  ["issues", "create"],
  ["issues", "read"],
  ["issues", "escalate"],
  ["issues", "assign"],
  ["issues", "resolve"],
  ["issues", "close"],
  ["issues", "reopen"],
];

function addHours(d, h) {
  const x = new Date(d);
  x.setHours(x.getHours() + h);
  return x;
}

function addDays(d, days) {
  const x = new Date(d);
  x.setDate(x.getDate() + days);
  return x;
}

function buildPrioritySnapshot(priority) {
  if (!priority) return null;
  return {
    priority_id: priority.priority_id,
    code: priority.code,
    name: priority.name,
    escalation_mode: priority.escalation_mode,
    auto_escalate_enabled: priority.auto_escalate_enabled,
    target_structure_id: priority.target_structure_id,
    target_department_id: priority.target_department_id,
    max_department_levels_to_skip: priority.max_department_levels_to_skip,
    max_structure_levels_to_skip: priority.max_structure_levels_to_skip,
    sla_hours: priority.sla_hours,
    auto_escalate_after_hours: priority.auto_escalate_after_hours,
    require_approval_before_close: priority.require_approval_before_close,
    require_top_department_review: priority.require_top_department_review,
    require_structure_admin_approval: priority.require_structure_admin_approval,
    reopen_after_value: priority.reopen_after_value,
    reopen_after_unit: priority.reopen_after_unit,
    captured_at: new Date().toISOString(),
  };
}

function slaDueAt(priority, fromDate) {
  if (!priority?.sla_hours) return null;
  return addHours(fromDate, Number(priority.sla_hours));
}

function firstWordTag(name) {
  const word = String(name || "")
    .trim()
    .split(/\s+/)[0];
  const tag = word.toLowerCase().replace(/[^a-z0-9]/g, "");
  return tag || "unit";
}

async function ensureDemoOrg(queryInterface, sequelize, now) {
  const [deptCount] = await sequelize.query(
    `SELECT COUNT(*)::int AS c FROM departments WHERE deleted_at IS NULL`,
    { type: QueryTypes.SELECT }
  );
  if (Number(deptCount?.c) > 0) {
    return { createdStructures: 0, createdDepartments: 0, createdUsers: 0 };
  }

  let createdStructures = 0;
  let createdDepartments = 0;
  let createdUsers = 0;

  const permissionIds = await resolvePermissionIds(sequelize, ISSUE_HANDLER_PERMISSIONS);
  const passwordHash = await bcrypt.hash("password", 10);

  for (const sector of DEMO_SECTORS) {
    const structureId = uuidv4();
    await queryInterface.bulkInsert("structures", [
      {
        structure_id: structureId,
        parent_id: null,
        name: `${STRUCT_NAME_PREFIX}${sector.name}`,
        level: 1,
        is_active: true,
        created_at: now,
        updated_at: now,
        deleted_at: null,
      },
    ]);
    createdStructures += 1;

    let rootDeptId = null;
    const deptRows = [];

    for (let i = 0; i < sector.departments.length; i += 1) {
      const deptId = uuidv4();
      const isRoot = i === 0;
      if (isRoot) rootDeptId = deptId;

      deptRows.push({
        department_id: deptId,
        structure_id: structureId,
        parent_id: isRoot ? null : rootDeptId,
        name: sector.departments[i],
        level: isRoot ? 0 : 1,
        is_active: true,
        created_at: now,
        updated_at: now,
        deleted_at: null,
      });
    }

    await queryInterface.bulkInsert("departments", deptRows);
    createdDepartments += deptRows.length;

    for (const dept of deptRows) {
      const structTag = firstWordTag(sector.name);
      const deptTag = firstWordTag(dept.name);
      const permissionGroupId = uuidv4();
      const userId = uuidv4();

      await queryInterface.bulkInsert("permission_groups", [
        {
          permission_group_id: permissionGroupId,
          name: `Demo issues — ${sector.name} / ${dept.name}`,
          description: `${SEED_MARKER}org|${dept.department_id}`,
          is_active: true,
          created_at: now,
          updated_at: now,
        },
      ]);

      await queryInterface.bulkInsert("structure_permission_groups", [
        {
          id: uuidv4(),
          structure_id: structureId,
          permission_group_id: permissionGroupId,
        },
      ]);

      await grantGroupPermissions(queryInterface, permissionGroupId, permissionIds);

      await queryInterface.bulkInsert("users", [
        {
          user_id: userId,
          full_name: `${dept.name} Reporter (${sector.name})`,
          email: `${structTag}.${deptTag}.reporter@${USER_EMAIL_DOMAIN}`,
          password: passwordHash,
          phone_number: null,
          is_first_logged_in: false,
          last_login_at: null,
          password_changed_at: null,
          is_active: true,
          structure_id: structureId,
          department_id: dept.department_id,
          otp: null,
          otp_expiry: null,
          created_at: now,
          updated_at: now,
          deleted_at: null,
        },
      ]);

      await queryInterface.bulkInsert("user_permission_groups", [
        {
          id: uuidv4(),
          user_id: userId,
          permission_group_id: permissionGroupId,
        },
      ]);

      createdUsers += 1;
    }
  }

  console.log(
    `[seed demo-issues] Created ${createdStructures} structures, ${createdDepartments} departments, ${createdUsers} users.`
  );

  return { createdStructures, createdDepartments, createdUsers };
}

module.exports = {
  async up(queryInterface) {
    const sequelize = queryInterface.sequelize;
    const now = new Date();

    const [existing] = await sequelize.query(
      `SELECT issue_id FROM issues WHERE reason LIKE :pat LIMIT 1`,
      { replacements: { pat: `${SEED_MARKER}%` }, type: QueryTypes.SELECT }
    );
    if (existing?.issue_id) {
      console.log("[seed demo-issues] Already seeded; skip.");
      return;
    }

    await ensureDemoOrg(queryInterface, sequelize, now);

    const departments = await sequelize.query(
      `SELECT d.department_id, d.name AS department_name, d.structure_id, d.parent_id,
              s.name AS structure_name
       FROM departments d
       INNER JOIN structures s ON s.structure_id = d.structure_id
       WHERE d.deleted_at IS NULL AND s.deleted_at IS NULL
       ORDER BY s.name ASC, d.level ASC, d.name ASC`,
      { type: QueryTypes.SELECT }
    );

    if (!departments.length) {
      console.log("[seed demo-issues] No departments; skip.");
      return;
    }

    const priorities = await sequelize.query(
      `SELECT * FROM issue_priorities WHERE is_active = true ORDER BY sort_order ASC`,
      { type: QueryTypes.SELECT }
    );
    const priorityByCode = new Map(priorities.map((p) => [p.code, p]));

    const categories = await sequelize.query(
      `SELECT issue_category_id, code, name FROM issue_categories WHERE is_active = true ORDER BY sort_order ASC`,
      { type: QueryTypes.SELECT }
    );
    const categoryByCode = new Map(categories.map((c) => [c.code, c]));
    const fallbackCategory =
      categoryByCode.get("OTHER") || categories[0] || null;

    if (!fallbackCategory?.issue_category_id) {
      console.log(
        "[seed demo-issues] No issue categories found; run seed-issue-categories first. Skip."
      );
      return;
    }

    const users = await sequelize.query(
      `SELECT user_id, structure_id, department_id, full_name
       FROM users
       WHERE deleted_at IS NULL AND is_active = true AND department_id IS NOT NULL`,
      { type: QueryTypes.SELECT }
    );

    const usersByDept = new Map();
    for (const u of users) {
      if (!usersByDept.has(u.department_id)) usersByDept.set(u.department_id, []);
      usersByDept.get(u.department_id).push(u);
    }

    const deptById = new Map(departments.map((d) => [d.department_id, d]));

    const issues = [];
    const activityLogs = [];
    const resolutions = [];
    const userAssignments = [];
    const reservedTicketNumbers = new Set();

    const ticketExistsInDb = async (ticketNumber) => {
      const [row] = await sequelize.query(
        `SELECT issue_id FROM issues WHERE ticket_number = :ticketNumber LIMIT 1`,
        { replacements: { ticketNumber }, type: QueryTypes.SELECT }
      );
      return Boolean(row?.issue_id);
    };

    let issueIndex = 0;

    for (const dept of departments) {
      const deptUsers = usersByDept.get(dept.department_id) || [];
      const raiser =
        deptUsers[0] ||
        users.find((u) => u.structure_id === dept.structure_id) ||
        users[0];

      if (!raiser) {
        console.warn(
          `[seed demo-issues] No user for department ${dept.department_name}; skipping dept.`
        );
        continue;
      }

      const handler = deptUsers[1] || deptUsers[0] || raiser;
      const parentDept = dept.parent_id
        ? deptById.get(dept.parent_id)
        : null;

      for (const status of ALL_STATUSES) {
        const priority =
          priorityByCode.get(PRIORITY_CODES[issueIndex % PRIORITY_CODES.length]) ||
          priorities[0];
        const snapshot = buildPrioritySnapshot(priority);
        const createdAt = addDays(now, -(issueIndex % 30));
        const issueId = uuidv4();

        let currentDeptId = dept.department_id;
        let currentStructId = dept.structure_id;
        let markedBy = null;
        let markedAt = null;
        let statusBeforeMark = null;
        let assignedToUserId = null;
        let closedAt = null;
        let closedBy = null;
        let lastEscalatedAt = null;

        if (status === "ESCALATED" && parentDept) {
          currentDeptId = parentDept.department_id;
          currentStructId = parentDept.structure_id;
          lastEscalatedAt = addHours(createdAt, 4);
        }

        if (status === "ASSIGNED" || status === "IN_PROGRESS") {
          assignedToUserId = handler.user_id;
        }

        if (status === "PENDING") {
          markedBy = handler.user_id;
          markedAt = addHours(createdAt, 2);
          statusBeforeMark = "OPEN";
        }

        if (status === "CLOSED") {
          closedAt = addHours(createdAt, 12);
          closedBy = raiser.user_id;
        }

        const title = `[Demo] ${dept.department_name} — ${STATUS_LABELS[status]}`;
        const ticketNumber = await generateUniqueTicketNumber({
          existsChecker: ticketExistsInDb,
          reserved: reservedTicketNumbers,
        });
        const categoryCodes = ["SYSTEM_ACCESS", "ACCOUNT_ISSUE", "DATA_CORRECTION", "SERVICE_REQUEST", "TECHNICAL_SUPPORT", "OTHER"];
        const category =
          categoryByCode.get(categoryCodes[issueIndex % categoryCodes.length]) ||
          fallbackCategory;

        issues.push({
          issue_id: issueId,
          ticket_number: ticketNumber,
          customer_full_name: `Demo Customer ${issueIndex + 1}`,
          customer_phone_number: `+251900${String(issueIndex + 1).padStart(6, "0")}`,
          issue_category_id:
            category?.issue_category_id || fallbackCategory.issue_category_id,
          title: title.length > 500 ? `${title.slice(0, 497)}…` : title,
          reason: `${SEED_MARKER}${dept.structure_name} / ${dept.department_name} · status=${status} · priority=${priority?.code || "—"}`,
          description: null,
          requested_action: null,
          structure_id: dept.structure_id,
          department_id: dept.department_id,
          raised_by_user_id: raiser.user_id,
          submitted_by_full_name: raiser.full_name,
          submitted_by_sector_name: dept.structure_name,
          submitted_by_department_name: dept.department_name,
          submitted_by_role_name: "Demo User",
          submitted_at: createdAt,
          current_assigned_department_id: currentDeptId,
          current_assigned_structure_id: currentStructId,
          priority_id: priority?.priority_id || null,
          status,
          marked_by_user_id: markedBy,
          marked_at: markedAt,
          status_before_mark: statusBeforeMark,
          assigned_to_user_id: assignedToUserId,
          sla_due_at: slaDueAt(priority, createdAt),
          escalation_rule_snapshot: snapshot ? JSON.stringify(snapshot) : null,
          closed_at: closedAt,
          closed_by: closedBy,
          last_escalated_at: lastEscalatedAt,
          created_at: createdAt,
          updated_at: now,
        });

        activityLogs.push({
          activity_id: uuidv4(),
          issue_id: issueId,
          action: "CREATED",
          actor_user_id: raiser.user_id,
          from_department_id: null,
          to_department_id: dept.department_id,
          from_structure_id: null,
          to_structure_id: dept.structure_id,
          previous_status: null,
          new_status: "OPEN",
          note: "Demo issue created by seeder",
          metadata: JSON.stringify({ seed: true, target_status: status }),
          is_automatic: false,
          created_at: createdAt,
        });

        if (status === "PENDING") {
          activityLogs.push({
            activity_id: uuidv4(),
            issue_id: issueId,
            action: "MARKED",
            actor_user_id: handler.user_id,
            from_department_id: dept.department_id,
            to_department_id: dept.department_id,
            from_structure_id: dept.structure_id,
            to_structure_id: dept.structure_id,
            previous_status: "OPEN",
            new_status: "PENDING",
            note: "Demo: marked for handling",
            metadata: null,
            is_automatic: false,
            created_at: markedAt,
          });
        }

        if (status === "ESCALATED" && parentDept) {
          activityLogs.push({
            activity_id: uuidv4(),
            issue_id: issueId,
            action: "ESCALATED",
            actor_user_id: handler.user_id,
            from_department_id: dept.department_id,
            to_department_id: parentDept.department_id,
            from_structure_id: dept.structure_id,
            to_structure_id: parentDept.structure_id,
            previous_status: "OPEN",
            new_status: "ESCALATED",
            note: "Demo: escalated to parent department",
            metadata: null,
            is_automatic: false,
            created_at: lastEscalatedAt,
          });
        }

        if (status === "RESOLVED" || status === "CLOSED" || status === "REOPENED") {
          const resolvedAt = addHours(createdAt, 6);
          resolutions.push({
            resolution_id: uuidv4(),
            issue_id: issueId,
            resolved_by: handler.user_id,
            action_taken: `Demo resolution for ${status} scenario in ${dept.department_name}.`,
            note: "Seeded resolution record",
            resolved_at: resolvedAt,
            created_at: resolvedAt,
          });
          activityLogs.push({
            activity_id: uuidv4(),
            issue_id: issueId,
            action: "RESOLVED",
            actor_user_id: handler.user_id,
            from_department_id: currentDeptId,
            to_department_id: currentDeptId,
            from_structure_id: currentStructId,
            to_structure_id: currentStructId,
            previous_status: "PENDING",
            new_status: "RESOLVED",
            note: "Demo: issue resolved",
            metadata: null,
            is_automatic: false,
            created_at: resolvedAt,
          });
        }

        if (status === "REOPENED") {
          activityLogs.push({
            activity_id: uuidv4(),
            issue_id: issueId,
            action: "REOPENED",
            actor_user_id: raiser.user_id,
            from_department_id: currentDeptId,
            to_department_id: currentDeptId,
            from_structure_id: currentStructId,
            to_structure_id: currentStructId,
            previous_status: "RESOLVED",
            new_status: "REOPENED",
            note: "Demo: reporter reopened the issue",
            metadata: null,
            is_automatic: false,
            created_at: addHours(createdAt, 10),
          });
        }

        if (status === "CLOSED") {
          activityLogs.push({
            activity_id: uuidv4(),
            issue_id: issueId,
            action: "CLOSED",
            actor_user_id: raiser.user_id,
            from_department_id: currentDeptId,
            to_department_id: currentDeptId,
            from_structure_id: currentStructId,
            to_structure_id: currentStructId,
            previous_status: "RESOLVED",
            new_status: "CLOSED",
            note: "Demo: issue closed by reporter",
            metadata: null,
            is_automatic: false,
            created_at: closedAt,
          });
        }

        if (
          assignedToUserId &&
          (status === "ASSIGNED" || status === "IN_PROGRESS" || status === "PENDING")
        ) {
          userAssignments.push({
            issue_user_assignment_id: uuidv4(),
            issue_id: issueId,
            user_id: assignedToUserId,
            assigned_by: handler.user_id,
            note: "Demo user assignment",
            created_at: addHours(createdAt, 1),
            updated_at: now,
          });
          activityLogs.push({
            activity_id: uuidv4(),
            issue_id: issueId,
            action: "ASSIGNED_TO_USER",
            actor_user_id: handler.user_id,
            from_department_id: dept.department_id,
            to_department_id: dept.department_id,
            from_structure_id: dept.structure_id,
            to_structure_id: dept.structure_id,
            previous_status: null,
            new_status: status,
            note: `Assigned to ${handler.full_name || "handler"}`,
            metadata: JSON.stringify({ user_id: assignedToUserId }),
            is_automatic: false,
            created_at: addHours(createdAt, 1),
          });
        }

        issueIndex += 1;
      }
    }

    if (!issues.length) {
      console.log("[seed demo-issues] No issues built; skip.");
      return;
    }

    await queryInterface.bulkInsert("issues", issues);
    if (activityLogs.length) {
      await queryInterface.bulkInsert("issue_activity_logs", activityLogs);
    }
    if (resolutions.length) {
      await queryInterface.bulkInsert("issue_resolutions", resolutions);
    }
    if (userAssignments.length) {
      await queryInterface.bulkInsert("issue_user_assignments", userAssignments);
    }

    console.log(
      `[seed demo-issues] Seeded ${issues.length} issues (${ALL_STATUSES.length} statuses × ${departments.length} departments), ` +
        `${activityLogs.length} activity logs, ${resolutions.length} resolutions, ${userAssignments.length} user assignments.`
    );
  },

  async down(queryInterface) {
    const sequelize = queryInterface.sequelize;

    const seeded = await sequelize.query(
      `SELECT issue_id FROM issues WHERE reason LIKE :pat`,
      { replacements: { pat: `${SEED_MARKER}%` }, type: QueryTypes.SELECT }
    );
    const issueIds = seeded.map((r) => r.issue_id);

    if (issueIds.length) {
      await queryInterface.bulkDelete("issue_user_assignments", {
        issue_id: issueIds,
      });
      await queryInterface.bulkDelete("issue_activity_logs", {
        issue_id: issueIds,
      });
      await queryInterface.bulkDelete("issue_resolutions", {
        issue_id: issueIds,
      });
      await queryInterface.bulkDelete("issues", { issue_id: issueIds });
    }

    const demoUsers = await sequelize.query(
      `SELECT user_id FROM users WHERE email LIKE :pat`,
      { replacements: { pat: `%@${USER_EMAIL_DOMAIN}` }, type: QueryTypes.SELECT }
    );
    const demoUserIds = demoUsers.map((r) => r.user_id);

    if (demoUserIds.length) {
      await queryInterface.bulkDelete("user_permission_groups", {
        user_id: demoUserIds,
      });
      await queryInterface.bulkDelete("users", { user_id: demoUserIds });
    }

    const demoGroups = await sequelize.query(
      `SELECT permission_group_id FROM permission_groups WHERE description LIKE :pat`,
      { replacements: { pat: `${SEED_MARKER}org|%` }, type: QueryTypes.SELECT }
    );
    const groupIds = demoGroups.map((r) => r.permission_group_id);

    if (groupIds.length) {
      await queryInterface.bulkDelete("permission_group_permissions", {
        permission_group_id: groupIds,
      });
      await queryInterface.bulkDelete("structure_permission_groups", {
        permission_group_id: groupIds,
      });
      await queryInterface.bulkDelete("permission_groups", {
        permission_group_id: groupIds,
      });
    }

    await sequelize.query(
      `DELETE FROM departments WHERE department_id IN (
        SELECT d.department_id FROM departments d
        INNER JOIN structures s ON s.structure_id = d.structure_id
        WHERE s.name LIKE :structPat
      )`,
      { replacements: { structPat: `${STRUCT_NAME_PREFIX}%` } }
    );

    await sequelize.query(
      `DELETE FROM structures WHERE name LIKE :pat`,
      { replacements: { pat: `${STRUCT_NAME_PREFIX}%` } }
    );

    console.log("[seed demo-issues] Rolled back demo issues and org data.");
  },
};
