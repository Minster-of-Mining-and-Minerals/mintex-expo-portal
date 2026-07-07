"use strict";
const { v4: uuidv4 } = require("uuid");

module.exports = {
  async up(queryInterface) {
    const now = new Date();
    const permissions = [
      { resource: "portal_settings", action: "read" },
      { resource: "portal_settings", action: "update" },
    ];

    for (const perm of permissions) {
      const [existing] = await queryInterface.sequelize.query(
        `SELECT permission_id FROM permissions
         WHERE LOWER(resource) = LOWER(:resource) AND LOWER(action) = LOWER(:action)
         LIMIT 1`,
        { replacements: perm }
      );

      if (!existing.length) {
        await queryInterface.bulkInsert("permissions", [
          {
            permission_id: uuidv4(),
            resource: perm.resource,
            action: perm.action,
            created_at: now,
            updated_at: now,
          },
        ]);
      }
    }
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete("permissions", {
      resource: "portal_settings",
    });
  },
};
