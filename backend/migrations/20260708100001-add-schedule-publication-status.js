"use strict";

const section15 = require("./schema/baseline/sections/15-schedule-publication");

module.exports = {
  async up(queryInterface, Sequelize) {
    await section15.up(queryInterface, Sequelize);

    await queryInterface.sequelize.query(`
      UPDATE event_schedules
      SET publication_status = 'PUBLISHED'
      WHERE publication_status IS NULL OR publication_status = ''
    `);
  },

  async down(queryInterface) {
    const { safeRemoveColumn } = require("../utils/migrationHelpers");

    await safeRemoveColumn(queryInterface, "event_schedules", "published_by");
    await safeRemoveColumn(queryInterface, "event_schedules", "published_at");
    await safeRemoveColumn(queryInterface, "event_schedules", "publication_status");
  },
};
