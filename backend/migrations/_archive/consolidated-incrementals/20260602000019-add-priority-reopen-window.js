"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn("issue_priorities", "reopen_after_value", {
      type: Sequelize.INTEGER,
      allowNull: true,
    });
    await queryInterface.addColumn("issue_priorities", "reopen_after_unit", {
      type: Sequelize.ENUM("HOUR", "DAY", "WEEK"),
      allowNull: true,
    });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn("issue_priorities", "reopen_after_unit");
    await queryInterface.removeColumn("issue_priorities", "reopen_after_value");
    await queryInterface.sequelize.query(
      'DROP TYPE IF EXISTS "enum_issue_priorities_reopen_after_unit";'
    );
  },
};
