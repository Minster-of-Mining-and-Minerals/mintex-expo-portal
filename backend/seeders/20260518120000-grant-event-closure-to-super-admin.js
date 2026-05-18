"use strict";

/**
 * Links event_closure permissions to the Super Admin role for databases
 * seeded before those permissions existed.
 */

const { v4: uuidv4 } = require("uuid");
const { QueryTypes } = require("sequelize");

const SUPER_ADMIN_ROLE_ID = "00000000-0000-4000-8000-000000000002";

module.exports = {
  async up(queryInterface) {
    const sequelize = queryInterface.sequelize;
    const now = new Date();

    const closurePerms = await sequelize.query(
      `SELECT permission_id FROM permissions WHERE resource = 'event_closure' AND is_active = true`,
      { type: QueryTypes.SELECT }
    );

    if (!closurePerms.length) {
      console.warn(
        "[grant event-closure super-admin] No event_closure permissions found."
      );
      return;
    }

    const existing = await sequelize.query(
      `SELECT permission_id FROM role_permissions WHERE role_id = :roleId`,
      {
        replacements: { roleId: SUPER_ADMIN_ROLE_ID },
        type: QueryTypes.SELECT,
      }
    );
    const existingIds = new Set(existing.map((r) => r.permission_id));

    const toInsert = closurePerms
      .filter((p) => !existingIds.has(p.permission_id))
      .map((p) => ({
        role_permission_id: uuidv4(),
        role_id: SUPER_ADMIN_ROLE_ID,
        permission_id: p.permission_id,
        is_active: true,
        created_at: now,
        updated_at: now,
      }));

    if (toInsert.length) {
      await queryInterface.bulkInsert("role_permissions", toInsert);
      console.log(
        `[grant event-closure super-admin] Added ${toInsert.length} permission(s) to Super Admin.`
      );
    }
  },

  async down(queryInterface) {
    const sequelize = queryInterface.sequelize;

    await sequelize.query(
      `DELETE FROM role_permissions
       WHERE role_id = :roleId
       AND permission_id IN (
         SELECT permission_id FROM permissions WHERE resource = 'event_closure'
       )`,
      { replacements: { roleId: SUPER_ADMIN_ROLE_ID } }
    );
  },
};
