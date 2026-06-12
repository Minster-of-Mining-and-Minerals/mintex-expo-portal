"use strict";

const { createTable } = require("../../tableRunner");
const attendancePermissionCategories = require("../../tables/attendancePermissionCategories");
const eventParticipants = require("../../tables/eventParticipants");

async function up(queryInterface, Sequelize) {
  await createTable(queryInterface, Sequelize, attendancePermissionCategories);
  await eventParticipants.absenceCategoryForeignKey.up(queryInterface);
}

module.exports = { up };
