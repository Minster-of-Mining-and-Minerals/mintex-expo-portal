"use strict";

const { createTable, dropTable } = require("./schema/tableRunner");
const issueReportingGuidelines = require("./schema/tables/issueReportingGuidelines");

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await createTable(queryInterface, Sequelize, issueReportingGuidelines);
  },

  async down(queryInterface) {
    await dropTable(queryInterface, issueReportingGuidelines);
  },
};
