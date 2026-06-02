"use strict";

const { createTable, dropTable } = require("./schema/tableRunner");
const attendancePermissionCategories = require("./schema/tables/attendancePermissionCategories");
const eventParticipants = require("./schema/tables/eventParticipants");

/**
 * Creates `attendance_permission_categories` and links the FK on
 * `event_participants.absence_permission_category_id` (table created in migration 03).
 *
 * @type {import('sequelize-cli').Migration}
 */
module.exports = {
  async up(queryInterface, Sequelize) {
    await createTable(queryInterface, Sequelize, attendancePermissionCategories);
    await eventParticipants.absenceCategoryForeignKey.up(queryInterface);
  },

  async down(queryInterface) {
    await eventParticipants.absenceCategoryForeignKey.down(queryInterface);
    await dropTable(queryInterface, attendancePermissionCategories);
  },
};
