"use strict";

const { QueryTypes } = require("sequelize");

const STATIC_ROLES = [
  {
    code: "admin",
    display_name: "Admin",
    description: "Mobile APK administrator with full mobile app capabilities.",
    sort_order: 1,
  },
  {
    code: "event_manager",
    display_name: "Event Manager",
    description: "Manages events and schedules from the mobile APK.",
    sort_order: 2,
  },
  {
    code: "agent",
    display_name: "Agent",
    description: "Field agent using the mobile APK for operational tasks.",
    sort_order: 3,
  },
];

/** Seed the three static mobile APK roles (no CRUD after this). */
module.exports = {
  async up(queryInterface) {
    const sequelize = queryInterface.sequelize;
    const now = new Date();

    for (const role of STATIC_ROLES) {
      const [existing] = await sequelize.query(
        `SELECT code FROM mobile_apk_roles WHERE code = :code LIMIT 1`,
        { replacements: { code: role.code }, type: QueryTypes.SELECT }
      );
      if (existing) continue;

      await queryInterface.bulkInsert("mobile_apk_roles", [
        {
          ...role,
          created_at: now,
          updated_at: now,
        },
      ]);
    }
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete(
      "mobile_apk_roles",
      { code: STATIC_ROLES.map((r) => r.code) },
      {}
    );
  },
};
