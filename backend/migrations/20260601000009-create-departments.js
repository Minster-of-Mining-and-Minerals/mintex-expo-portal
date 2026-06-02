"use strict";

const { createTable, dropTable } = require("./schema/tableRunner");
const departments = require("./schema/tables/departments");

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await createTable(queryInterface, Sequelize, departments);
    await departments.usersDepartmentColumn.up(queryInterface, Sequelize);
  },

  async down(queryInterface) {
    await departments.usersDepartmentColumn.down(queryInterface);
    await dropTable(queryInterface, departments);
  },
};
