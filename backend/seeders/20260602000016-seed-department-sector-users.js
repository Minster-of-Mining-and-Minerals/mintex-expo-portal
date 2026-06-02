"use strict";

/**
 * For each department in each structure (sector):
 * - Creates a permission group scoped to that structure (idempotent per department).
 * - Creates two users assigned to that department with emails:
 *   {structureFirstWord}_{departmentFirstWord}_user_1@user.com
 *   {structureFirstWord}_{departmentFirstWord}_user_2@user.com
 *
 * is_first_logged_in = false (must change password / first-login flow on sign-in).
 * Default password: `password`
 *
 * Run after: structures, departments, seed-permissions (20260602000001).
 */

const { v4: uuidv4 } = require("uuid");
const bcrypt = require("bcrypt");
const { QueryTypes, Op } = require("sequelize");

const SEED_DESC_PREFIX = "SEED:department-sector-users|";
const EMAIL_DOMAIN = "user.com";

const STAFF_PERMISSIONS = [
  ["dashboard", "view"],
  ["structures", "read"],
  ["departments", "read"],
  ["departments", "create"],
  ["departments", "update"],
  ["departments", "assign_users"],
  ["events", "read"],
  ["events", "create"],
  ["events", "update"],
  ["events", "toggle_status"],
  ["event_schedules", "read"],
  ["event_schedules", "create"],
  ["event_schedules", "update"],
  ["event_participants", "read"],
  ["event_participants", "register"],
  ["event_participants", "view_qr"],
  ["check_in", "read_status"],
  ["check_in", "qr"],
  ["session_closure", "access"],
  ["session_closure", "upload_recording"],
  ["session_closure", "upload_photos"],
  ["session_closure", "close"],
  ["session_closure", "view_submissions"],
  ["absence_permission", "read"],
  ["absence_permission", "grant"],
  ["attendance_permission_category", "read"],
  ["issues", "create"],
  ["issues", "read"],
  ["issues", "escalate"],
  ["issues", "assign"],
  ["issues", "resolve"],
  ["issues", "close"],
  ["issues", "reopen"],
];

function firstWordTag(name) {
  if (!name || typeof name !== "string") return "unit";
  const word = name.trim().split(/\s+/)[0];
  const tag = word.toLowerCase().replace(/[^a-z0-9]/g, "");
  return tag || "unit";
}

function buildEmail(structTag, deptTag, userNum, usedEmails) {
  let email = `${structTag}_${deptTag}_user_${userNum}@${EMAIL_DOMAIN}`;
  let suffix = 1;
  while (usedEmails.has(email)) {
    email = `${structTag}_${deptTag}_user_${userNum}_${suffix}@${EMAIL_DOMAIN}`;
    suffix += 1;
  }
  usedEmails.add(email);
  return email;
}

function truncateFullName(text) {
  const s = String(text || "").trim();
  return s.length > 100 ? `${s.slice(0, 97)}…` : s;
}

function groupNameFor(structureName, departmentName) {
  const base = `Dept staff — ${structureName} / ${departmentName}`;
  return base.length > 150 ? `${base.slice(0, 147)}…` : base;
}

module.exports = {
  async up(queryInterface) {
    const sequelize = queryInterface.sequelize;
    const now = new Date();

    const departments = await sequelize.query(
      `SELECT d.department_id, d.name AS department_name, d.structure_id,
              s.name AS structure_name
       FROM departments d
       INNER JOIN structures s ON s.structure_id = d.structure_id
       WHERE d.deleted_at IS NULL AND s.deleted_at IS NULL
       ORDER BY s.name ASC, d.name ASC`,
      { type: QueryTypes.SELECT }
    );

    if (!departments.length) {
      console.log(
        "[seed department-sector-users] No departments found; create structures and departments first."
      );
      return;
    }

    const permissionRows = await sequelize.query(
      `SELECT permission_id, resource, action FROM permissions WHERE is_active = true`,
      { type: QueryTypes.SELECT }
    );
    const permKey = (r, a) => `${r}:${a}`.toLowerCase();
    const permissionIdByKey = new Map(
      permissionRows.map((p) => [permKey(p.resource, p.action), p.permission_id])
    );

    const permissionIds = [];
    for (const [resource, action] of STAFF_PERMISSIONS) {
      const id = permissionIdByKey.get(permKey(resource, action));
      if (id) permissionIds.push(id);
      else {
        console.warn(
          `[seed department-sector-users] Missing permission ${resource}:${action}; skipping grant.`
        );
      }
    }

    if (!permissionIds.length) {
      throw new Error(
        "[seed department-sector-users] No permissions in DB. Run seed-permissions first."
      );
    }

    const passwordHash = await bcrypt.hash("password", 10);
    const usedEmails = new Set(
      (
        await sequelize.query(`SELECT email FROM users WHERE email LIKE :pattern`, {
          replacements: { pattern: `%@${EMAIL_DOMAIN}` },
          type: QueryTypes.SELECT,
        })
      ).map((r) => r.email.toLowerCase())
    );

    let createdDepts = 0;
    let createdUsers = 0;

    for (const row of departments) {
      const { department_id, department_name, structure_id, structure_name } =
        row;

      const [existing] = await sequelize.query(
        `SELECT pg.permission_group_id
         FROM permission_groups pg
         WHERE pg.description = :desc
         LIMIT 1`,
        {
          replacements: { desc: `${SEED_DESC_PREFIX}${department_id}` },
          type: QueryTypes.SELECT,
        }
      );

      if (existing?.permission_group_id) {
        console.log(
          `[seed department-sector-users] Skip department ${department_name} (${department_id}) — already seeded.`
        );
        continue;
      }

      const structTag = firstWordTag(structure_name);
      const deptTag = firstWordTag(department_name);
      const permissionGroupId = uuidv4();

      await queryInterface.bulkInsert("permission_groups", [
        {
          permission_group_id: permissionGroupId,
          name: groupNameFor(structure_name, department_name),
          description: `${SEED_DESC_PREFIX}${department_id}`,
          is_active: true,
          created_at: now,
          updated_at: now,
        },
      ]);

      await queryInterface.bulkInsert("structure_permission_groups", [
        {
          id: uuidv4(),
          structure_id,
          permission_group_id: permissionGroupId,
        },
      ]);

      await queryInterface.bulkInsert(
        "permission_group_permissions",
        permissionIds.map((permission_id) => ({
          permission_group_id: permissionGroupId,
          permission_id,
          created_at: now,
        }))
      );

      const usersToInsert = [];
      const userGroupLinks = [];

      for (let n = 1; n <= 2; n += 1) {
        const userId = uuidv4();
        const email = buildEmail(structTag, deptTag, n, usedEmails);
        usersToInsert.push({
          user_id: userId,
          full_name: truncateFullName(
            `${structure_name} ${department_name} User ${n}`
          ),
          email,
          password: passwordHash,
          phone_number: null,
          is_first_logged_in: false,
          last_login_at: null,
          password_changed_at: null,
          is_active: true,
          structure_id,
          department_id,
          otp: null,
          otp_expiry: null,
          created_at: now,
          updated_at: now,
          deleted_at: null,
        });
        userGroupLinks.push({
          id: uuidv4(),
          user_id: userId,
          permission_group_id: permissionGroupId,
        });
      }

      await queryInterface.bulkInsert("users", usersToInsert);
      await queryInterface.bulkInsert("user_permission_groups", userGroupLinks);

      createdDepts += 1;
      createdUsers += 2;
      console.log(
        `[seed department-sector-users] ${structure_name} / ${department_name} → ${usersToInsert[0].email}, ${usersToInsert[1].email}`
      );
    }

    console.log(
      `[seed department-sector-users] Done: ${createdUsers} users across ${createdDepts} departments.`
    );
  },

  async down(queryInterface) {
    const sequelize = queryInterface.sequelize;

    const groups = await sequelize.query(
      `SELECT permission_group_id FROM permission_groups WHERE description LIKE :pattern`,
      {
        replacements: { pattern: `${SEED_DESC_PREFIX}%` },
        type: QueryTypes.SELECT,
      }
    );

    const groupIds = groups.map((g) => g.permission_group_id);
    if (!groupIds.length) return;

    const linkedUsers = await sequelize.query(
      `SELECT DISTINCT user_id FROM user_permission_groups
       WHERE permission_group_id IN (:groupIds)`,
      {
        replacements: { groupIds },
        type: QueryTypes.SELECT,
      }
    );
    const userIds = linkedUsers.map((r) => r.user_id);

    await queryInterface.bulkDelete(
      "user_permission_groups",
      { permission_group_id: { [Op.in]: groupIds } },
      {}
    );

    if (userIds.length) {
      await queryInterface.bulkDelete(
        "users",
        { user_id: { [Op.in]: userIds } },
        {}
      );
    }

    await queryInterface.bulkDelete(
      "structure_permission_groups",
      { permission_group_id: { [Op.in]: groupIds } },
      {}
    );

    await queryInterface.bulkDelete(
      "permission_group_permissions",
      { permission_group_id: { [Op.in]: groupIds } },
      {}
    );

    await queryInterface.bulkDelete(
      "permission_groups",
      { permission_group_id: { [Op.in]: groupIds } },
      {}
    );
  },
};
