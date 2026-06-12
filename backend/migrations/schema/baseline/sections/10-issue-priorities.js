"use strict";

const { createTable } = require("../../tableRunner");
const issuePriorities = require("../../tables/issuePriorities");

async function up(queryInterface, Sequelize) {
  await createTable(queryInterface, Sequelize, issuePriorities);
}

module.exports = { up };
