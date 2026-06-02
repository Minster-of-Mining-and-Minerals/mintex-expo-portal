"use strict";

const { createTable, dropTable } = require("./schema/tableRunner");
const issuePriorities = require("./schema/tables/issuePriorities");

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await createTable(queryInterface, Sequelize, issuePriorities);
  },

  async down(queryInterface) {
    await dropTable(queryInterface, issuePriorities);
  },
};
