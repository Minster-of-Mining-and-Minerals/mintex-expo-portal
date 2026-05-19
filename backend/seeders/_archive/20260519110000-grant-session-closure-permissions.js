"use strict";

/**
 * Grants session_closure permissions to structure-staff groups and Super Admin.
 */

const { v4: uuidv4 } = require("uuid");
const { QueryTypes } = require("sequelize");

const SEED_DESC_PREFIX = "SEED:structure-staff|";
const SUPER_ADMIN_ROLE_ID = "00000000-0000-4000-8000-000000000002";

const SESSION_CLOSURE_PERMISSIONS = [
  ["session_closure", "access"],
  ["session_closure", "upload_recording"],
  ["session_closure", "upload_photos"],
  ["session_closure", "close"],
  ["session_closure", "view_submissions"],
];

module.exports = {
  async up(queryInterface) {
    const sequelize = queryInterface.sequelize;
    const now = new Date();

    const permissionRows = await sequelize.query(
      `SELECT permission_id, resource, action FROM permissions WHERE is_active = true`,
      { type: QueryTypes.SELECT }
    );
    const permKey = (r, a) => `${r}:${a}`.toLowerCase();
    const permissionIdByKey = new Map(
      permissionRows.map((p) => [permKey(p.resource, p.action), p.permission_id])
    );

    const permissionIds = [];
    for (const [resource, action] of SESSION_CLOSURE_PERMISSIONS) {
      const id = permissionIdByKey.get(permKey(resource, action));
      if (id) permissionIds.push(id);
    }

    if (!permissionIds.length) {
      console.warn(
        "[grant session-closure] No session_closure permissions found. Run seed-permissions first."
      );
      return;
    }

    const groups = await sequelize.query(
      `SELECT permission_group_id FROM permission_groups WHERE description LIKE :pattern`,
      {
        replacements: { pattern: `${SEED_DESC_PREFIX}%` },
        type: QueryTypes.SELECT,
      }
    );

    for (const group of groups) {
      const existing = await sequelize.query(
        `SELECT permission_id FROM permission_group_permissions WHERE permission_group_id = :groupId`,
        {
          replacements: { groupId: group.permission_group_id },
          type: QueryTypes.SELECT,
        }
      );
      const existingIds = new Set(existing.map((r) => r.permission_id));
      const toInsert = permissionIds
        .filter((pid) => !existingIds.has(pid))
        .map((permission_id) => ({
          permission_group_id: group.permission_group_id,
          permission_id,
          created_at: now,
        }));
      if (toInsert.length) {
        await queryInterface.bulkInsert("permission_group_permissions", toInsert);
      }
    }

    const existingRole = await sequelize.query(
      `SELECT permission_id FROM role_permissions WHERE role_id = :roleId`,
      {
        replacements: { roleId: SUPER_ADMIN_ROLE_ID },
        type: QueryTypes.SELECT,
      }
    );
    const existingRoleIds = new Set(existingRole.map((r) => r.permission_id));
    const roleToInsert = permissionIds
      .filter((pid) => !existingRoleIds.has(pid))
      .map((permission_id) => ({
        role_permission_id: uuidv4(),
        role_id: SUPER_ADMIN_ROLE_ID,
        permission_id,
        is_active: true,
        created_at: now,
        updated_at: now,
      }));
    if (roleToInsert.length) {
      await queryInterface.bulkInsert("role_permissions", roleToInsert);
    }

    console.log(
      `[grant session-closure] Granted to ${groups.length} staff group(s) and Super Admin.`
    );
  },

  async down(queryInterface) {
    const sequelize = queryInterface.sequelize;
    const permissionRows = await sequelize.query(
      `SELECT permission_id FROM permissions WHERE resource = 'session_closure'`,
      { type: QueryTypes.SELECT }
    );
    const ids = permissionRows.map((p) => p.permission_id);
    if (!ids.length) return;

    await sequelize.query(
      `DELETE FROM permission_group_permissions WHERE permission_id IN (:ids)`,
      { replacements: { ids } }
    );
    await sequelize.query(
      `DELETE FROM role_permissions WHERE permission_id IN (:ids)`,
      { replacements: { ids } }
    );
  },
};
