"use strict";

const { createTable } = require("../../tableRunner");
const departments = require("../../tables/departments");

async function up(queryInterface, Sequelize) {
  await createTable(queryInterface, Sequelize, departments);
  await departments.usersDepartmentColumn.up(queryInterface, Sequelize);
}

module.exports = { up };
