"use strict";

/**
 * Grants event_closure permissions to existing structure-staff permission groups
 * created by 20260514120000-seed-structure-staff-permission-groups.js.
 * Safe to re-run (skips duplicates).
 */

const { QueryTypes } = require("sequelize");

const SEED_DESC_PREFIX = "SEED:structure-staff|";

const EVENT_CLOSURE_PERMISSIONS = [
  ["event_closure", "access"],
  ["event_closure", "upload_recording"],
  ["event_closure", "upload_photos"],
  ["event_closure", "close"],
  ["event_closure", "view_submissions"],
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
    for (const [resource, action] of EVENT_CLOSURE_PERMISSIONS) {
      const id = permissionIdByKey.get(permKey(resource, action));
      if (id) permissionIds.push(id);
    }

    if (!permissionIds.length) {
      console.warn(
        "[grant event-closure] No event_closure permissions found. Run seed-permissions first."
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

    if (!groups.length) {
      console.log("[grant event-closure] No structure-staff groups found; skipping.");
      return;
    }

    for (const group of groups) {
      const existing = await sequelize.query(
        `SELECT permission_id FROM permission_group_permissions
         WHERE permission_group_id = :groupId`,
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

    console.log(
      `[grant event-closure] Updated ${groups.length} structure-staff permission group(s).`
    );
  },

  async down(queryInterface) {
    const sequelize = queryInterface.sequelize;

    const permissionRows = await sequelize.query(
      `SELECT permission_id FROM permissions WHERE resource = 'event_closure'`,
      { type: QueryTypes.SELECT }
    );
    const ids = permissionRows.map((p) => p.permission_id);
    if (!ids.length) return;

    await sequelize.query(
      `DELETE FROM permission_group_permissions
       WHERE permission_id IN (:ids)
       AND permission_group_id IN (
         SELECT permission_group_id FROM permission_groups
         WHERE description LIKE :pattern
       )`,
      {
        replacements: { ids, pattern: `${SEED_DESC_PREFIX}%` },
      }
    );
  },
};
