"use strict";

const { createTable } = require("../../tableRunner");
const issueReportingGuidelines = require("../../tables/issueReportingGuidelines");

async function up(queryInterface, Sequelize) {
  await createTable(queryInterface, Sequelize, issueReportingGuidelines);
}

module.exports = { up };
