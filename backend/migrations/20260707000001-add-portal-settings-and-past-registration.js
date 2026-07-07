"use strict";

const section14 = require("./schema/baseline/sections/14-portal-settings");

module.exports = {
  async up(queryInterface, Sequelize) {
    await section14.up(queryInterface, Sequelize);
  },

  async down(queryInterface) {
    const { safeDropTable, safeRemoveColumn } = require("../utils/migrationHelpers");

    await safeRemoveColumn(queryInterface, "event_schedules", "submitter_name");
    await safeRemoveColumn(queryInterface, "event_schedules", "registration_source");
    await safeDropTable(queryInterface, "system_portal_settings");
  },
};
