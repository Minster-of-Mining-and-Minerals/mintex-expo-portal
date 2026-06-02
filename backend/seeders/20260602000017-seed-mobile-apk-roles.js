"use strict";

/** Seed the three static mobile APK roles (no CRUD after this). */
module.exports = {
  async up(queryInterface) {
    const now = new Date();
    await queryInterface.bulkInsert("mobile_apk_roles", [
      {
        code: "admin",
        display_name: "Admin",
        description: "Mobile APK administrator with full mobile app capabilities.",
        sort_order: 1,
        created_at: now,
        updated_at: now,
      },
      {
        code: "event_manager",
        display_name: "Event Manager",
        description: "Manages events and schedules from the mobile APK.",
        sort_order: 2,
        created_at: now,
        updated_at: now,
      },
      {
        code: "agent",
        display_name: "Agent",
        description: "Field agent using the mobile APK for operational tasks.",
        sort_order: 3,
        created_at: now,
        updated_at: now,
      },
    ]);
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete(
      "mobile_apk_roles",
      {
        code: ["admin", "event_manager", "agent"],
      },
      {}
    );
  },
};
