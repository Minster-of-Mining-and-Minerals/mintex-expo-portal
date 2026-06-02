"use strict";

const { v4: uuidv4 } = require("uuid");
const { QueryTypes } = require("sequelize");

const SUPER_ADMIN_ROLE_ID = "00000000-0000-4000-8000-000000000002";

const MOBILE_APK_PERMS = [
  ["mobile_apk_roles", "read"],
  ["mobile_apk_roles", "assign"],
];

/** Idempotent grant of mobile_apk_roles permissions to Super Admin. */
module.exports = {
  async up(queryInterface) {
    const sequelize = queryInterface.sequelize;
    const now = new Date();

    for (const [resource, action] of MOBILE_APK_PERMS) {
      const [perm] = await sequelize.query(
        `SELECT permission_id FROM permissions WHERE resource = :resource AND action = :action LIMIT 1`,
        { replacements: { resource, action }, type: QueryTypes.SELECT }
      );
      if (!perm?.permission_id) continue;

      const [linked] = await sequelize.query(
        `SELECT role_permission_id FROM role_permissions
         WHERE role_id = :roleId AND permission_id = :permissionId LIMIT 1`,
        {
          replacements: { roleId: SUPER_ADMIN_ROLE_ID, permissionId: perm.permission_id },
          type: QueryTypes.SELECT,
        }
      );

      if (!linked) {
        await queryInterface.bulkInsert("role_permissions", [
          {
            role_permission_id: uuidv4(),
            role_id: SUPER_ADMIN_ROLE_ID,
            permission_id: perm.permission_id,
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
    for (const [resource, action] of MOBILE_APK_PERMS) {
      const [perm] = await sequelize.query(
        `SELECT permission_id FROM permissions WHERE resource = :resource AND action = :action LIMIT 1`,
        { replacements: { resource, action }, type: QueryTypes.SELECT }
      );
      if (perm?.permission_id) {
        await queryInterface.bulkDelete(
          "role_permissions",
          { role_id: SUPER_ADMIN_ROLE_ID, permission_id: perm.permission_id },
          {}
        );
      }
    }
  },
};
