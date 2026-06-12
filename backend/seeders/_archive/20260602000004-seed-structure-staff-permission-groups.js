"use strict";

/**
 * For each existing structure (not soft-deleted):
 * - Creates one permission group scoped to that structure (via structure_permission_groups).
 * - Attaches a sensible "structure staff" permission set (dashboard, structures read, events, schedules, participants, check-in).
 * - Creates two demo users tied to the structure and assigns them to that permission group.
 *
 * Idempotent per structure: skips if a seed group already exists for that structure_id.
 *
 * Default password for seeded users: `password` (same as admin demo seeder).
 *
 * Emails: staff1.<structure_id>@structure-staff.demo.local and staff2.<structure_id>@...
 */

const { v4: uuidv4 } = require("uuid");
const bcrypt = require("bcrypt");
const { QueryTypes, Op } = require("sequelize");

const SEED_DESC_PREFIX = "SEED:structure-staff|";
const SEED_EMAIL_DOMAIN = "structure-staff.demo.local";

/** [resource, action] — must match rows in `permissions` from seed-permissions */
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
];

function groupNameForStructure(name) {
  const base = `Staff — ${name || "Structure"}`;
  return base.length > 150 ? base.slice(0, 147) + "…" : base;
}

function truncateFullName(prefix, structureName) {
  const s = `${prefix} ${structureName || ""}`.trim();
  return s.length > 100 ? s.slice(0, 97) + "…" : s;
}

module.exports = {
  async up(queryInterface, Sequelize) {
    const sequelize = queryInterface.sequelize;
    const now = new Date();

    const structures = await sequelize.query(
      `SELECT structure_id, name FROM structures WHERE deleted_at IS NULL ORDER BY name ASC`,
      { type: QueryTypes.SELECT }
    );

    if (!structures.length) {
      // eslint-disable-next-line no-console
      console.log(
        "[seed structure-staff] No structures found; skipping (create structures first, then re-run this seeder)."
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
        // eslint-disable-next-line no-console
        console.warn(
          `[seed structure-staff] Missing permission ${resource}:${action} in DB; skipping that grant.`
        );
      }
    }

    if (!permissionIds.length) {
      throw new Error(
        "[seed structure-staff] No matching permissions in database. Run seed-permissions first."
      );
    }

    const passwordHash = await bcrypt.hash("password", 10);

    for (const row of structures) {
      const structureId = row.structure_id;
      const structureName = row.name;

      const [existing] = await sequelize.query(
        `SELECT pg.permission_group_id
         FROM permission_groups pg
         INNER JOIN structure_permission_groups spg
           ON spg.permission_group_id = pg.permission_group_id
           AND spg.structure_id = :structureId
         WHERE pg.description LIKE :descPattern
         LIMIT 1`,
        {
          replacements: {
            structureId,
            descPattern: `${SEED_DESC_PREFIX}%`,
          },
          type: QueryTypes.SELECT,
        }
      );

      if (existing?.permission_group_id) {
        // eslint-disable-next-line no-console
        console.log(
          `[seed structure-staff] Skip structure ${structureId} (seed group already exists).`
        );
        continue;
      }

      const permissionGroupId = uuidv4();
      const description = `${SEED_DESC_PREFIX}${structureId}`;

      await queryInterface.bulkInsert("permission_groups", [
        {
          permission_group_id: permissionGroupId,
          name: groupNameForStructure(structureName),
          description,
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

      await queryInterface.bulkInsert(
        "permission_group_permissions",
        permissionIds.map((permission_id) => ({
          permission_group_id: permissionGroupId,
          permission_id,
          created_at: now,
        }))
      );

      const user1Id = uuidv4();
      const user2Id = uuidv4();
      const email1 = `staff1.${structureId}@${SEED_EMAIL_DOMAIN}`;
      const email2 = `staff2.${structureId}@${SEED_EMAIL_DOMAIN}`;

      await queryInterface.bulkInsert("users", [
        {
          user_id: user1Id,
          full_name: truncateFullName("Staff (A)", structureName),
          email: email1,
          password: passwordHash,
          phone_number: null,
          is_first_logged_in: false,
          last_login_at: null,
          password_changed_at: null,
          is_active: true,
          structure_id: structureId,
          otp: null,
          otp_expiry: null,
          created_at: now,
          updated_at: now,
          deleted_at: null,
        },
        {
          user_id: user2Id,
          full_name: truncateFullName("Staff (B)", structureName),
          email: email2,
          password: passwordHash,
          phone_number: null,
          is_first_logged_in: false,
          last_login_at: null,
          password_changed_at: null,
          is_active: true,
          structure_id: structureId,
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
          user_id: user1Id,
          permission_group_id: permissionGroupId,
        },
        {
          id: uuidv4(),
          user_id: user2Id,
          permission_group_id: permissionGroupId,
        },
      ]);

      // eslint-disable-next-line no-console
      console.log(
        `[seed structure-staff] Structure "${structureName}" → group ${permissionGroupId}, users ${email1}, ${email2}`
      );
    }
  },

  async down(queryInterface, Sequelize) {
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

    await queryInterface.bulkDelete(
      "user_permission_groups",
      { permission_group_id: { [Op.in]: groupIds } },
      {}
    );

    await queryInterface.bulkDelete(
      "users",
      { email: { [Op.like]: `%@${SEED_EMAIL_DOMAIN}` } },
      {}
    );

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
