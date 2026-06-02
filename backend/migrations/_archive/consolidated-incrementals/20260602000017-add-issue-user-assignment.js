"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn("issues", "assigned_to_user_id", {
      type: Sequelize.UUID,
      allowNull: true,
      references: { model: "users", key: "user_id" },
      onUpdate: "CASCADE",
      onDelete: "SET NULL",
    });

    await queryInterface.addIndex("issues", ["assigned_to_user_id"]);

    await queryInterface.sequelize.query(`
      ALTER TYPE "enum_issue_activity_logs_action"
      ADD VALUE IF NOT EXISTS 'ASSIGNED_TO_USER';
    `);
    await queryInterface.sequelize.query(`
      ALTER TYPE "enum_issue_activity_logs_action"
      ADD VALUE IF NOT EXISTS 'USER_UNASSIGNED';
    `);
    await queryInterface.sequelize.query(`
      ALTER TYPE "enum_issue_activity_logs_action"
      ADD VALUE IF NOT EXISTS 'DEPARTMENT_UNASSIGNED';
    `);
  },

  async down(queryInterface) {
    await queryInterface.removeIndex("issues", ["assigned_to_user_id"]);
    await queryInterface.removeColumn("issues", "assigned_to_user_id");
  },
};
