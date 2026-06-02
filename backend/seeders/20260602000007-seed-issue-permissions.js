"use strict";

const { v4: uuidv4 } = require("uuid");
const { QueryTypes } = require("sequelize");

const SUPER_ADMIN_ROLE_ID = "00000000-0000-4000-8000-000000000002";

const ISSUE_PERMISSIONS = [
  ["issues", "create"],
  ["issues", "read"],
  ["issues", "read_all"],
  ["issues", "update"],
  ["issues", "escalate"],
  ["issues", "assign"],
  ["issues", "resolve"],
  ["issues", "close"],
  ["issues", "reopen"],
  ["issue_priorities", "create"],
  ["issue_priorities", "read"],
  ["issue_priorities", "update"],
  ["issue_priorities", "delete"],
  ["issue_categories", "create"],
  ["issue_categories", "read"],
  ["issue_categories", "update"],
  ["issue_categories", "delete"],
];

module.exports = {
  async up(queryInterface) {
    const sequelize = queryInterface.sequelize;
    const now = new Date();

    for (const [resource, action] of ISSUE_PERMISSIONS) {
      const [existing] = await sequelize.query(
        `SELECT permission_id FROM permissions WHERE resource = :resource AND action = :action LIMIT 1`,
        { replacements: { resource, action }, type: QueryTypes.SELECT }
      );

      let permissionId = existing?.permission_id;
      if (!permissionId) {
        permissionId = uuidv4();
        await queryInterface.bulkInsert("permissions", [
          {
            permission_id: permissionId,
            resource,
            action,
            is_active: true,
            created_at: now,
            updated_at: now,
          },
        ]);
      }

      const [linked] = await sequelize.query(
        `SELECT role_permission_id FROM role_permissions
         WHERE role_id = :roleId AND permission_id = :permissionId LIMIT 1`,
        {
          replacements: { roleId: SUPER_ADMIN_ROLE_ID, permissionId },
          type: QueryTypes.SELECT,
        }
      );

      if (!linked) {
        await queryInterface.bulkInsert("role_permissions", [
          {
            role_permission_id: uuidv4(),
            role_id: SUPER_ADMIN_ROLE_ID,
            permission_id: permissionId,
            is_active: true,
            created_at: now,
            updated_at: now,
          },
        ]);
      }
    }
  },

  async down(queryInterface) {
    const sequelize = queryInterface.sequelize;
    for (const [resource, action] of ISSUE_PERMISSIONS) {
      const [perm] = await sequelize.query(
        `SELECT permission_id FROM permissions WHERE resource = :resource AND action = :action LIMIT 1`,
        { replacements: { resource, action }, type: QueryTypes.SELECT }
      );
      if (perm?.permission_id) {
        await queryInterface.bulkDelete(
          "role_permissions",
          { permission_id: perm.permission_id },
          {}
        );
        await queryInterface.bulkDelete(
          "permissions",
          { permission_id: perm.permission_id },
          {}
        );
      }
    }
  },
};
