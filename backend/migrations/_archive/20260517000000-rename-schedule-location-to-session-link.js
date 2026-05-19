"use strict";

module.exports = {
  async up(queryInterface) {
    await queryInterface.renameColumn(
      "event_schedules",
      "location",
      "session_link"
    );
  },

  async down(queryInterface) {
    await queryInterface.renameColumn(
      "event_schedules",
      "session_link",
      "location"
    );
  },
};
