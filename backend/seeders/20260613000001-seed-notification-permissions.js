"use strict";

const { v4: uuidv4 } = require("uuid");

module.exports = {
  async up(queryInterface) {
    const sequelize = queryInterface.sequelize;
    const now = new Date();

    const permissions = [
      { resource: "notification_settings", action: "read" },
      { resource: "notification_settings", action: "update" },
      { resource: "notification_logs", action: "read" },
    ];

    for (const { resource, action } of permissions) {
      const [existing] = await sequelize.query(
        `SELECT permission_id FROM permissions
         WHERE LOWER(resource) = LOWER(:resource)
           AND LOWER(action) = LOWER(:action)
         LIMIT 1`,
        {
          replacements: { resource, action },
          type: sequelize.QueryTypes.SELECT,
        }
      );

      if (existing?.permission_id) continue;

      const permissionId = uuidv4();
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
  },

  async down(queryInterface) {
    const sequelize = queryInterface.sequelize;
    const pairs = [
      ["notification_settings", "read"],
      ["notification_settings", "update"],
      ["notification_logs", "read"],
    ];

    for (const [resource, action] of pairs) {
      await sequelize.query(
        `DELETE FROM permissions
         WHERE LOWER(resource) = LOWER(:resource)
           AND LOWER(action) = LOWER(:action)`,
        { replacements: { resource, action } }
      );
    }
  },
};
