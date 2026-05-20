"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn("issues", "marked_by_user_id", {
      type: Sequelize.UUID,
      allowNull: true,
      references: { model: "users", key: "user_id" },
      onUpdate: "CASCADE",
      onDelete: "SET NULL",
    });
    await queryInterface.addColumn("issues", "marked_at", {
      type: Sequelize.DATE,
      allowNull: true,
    });
    await queryInterface.addColumn("issues", "status_before_mark", {
      type: Sequelize.STRING(50),
      allowNull: true,
    });

    await queryInterface.addIndex("issues", ["marked_by_user_id"]);

    await queryInterface.sequelize.query(
      `ALTER TYPE "enum_issues_status" ADD VALUE IF NOT EXISTS 'PENDING';`
    );
    await queryInterface.sequelize.query(
      `ALTER TYPE "enum_issue_activity_logs_action" ADD VALUE IF NOT EXISTS 'MARKED';`
    );
    await queryInterface.sequelize.query(
      `ALTER TYPE "enum_issue_activity_logs_action" ADD VALUE IF NOT EXISTS 'RELEASED';`
    );
  },

  async down(queryInterface) {
    await queryInterface.removeIndex("issues", ["marked_by_user_id"]);
    await queryInterface.removeColumn("issues", "status_before_mark");
    await queryInterface.removeColumn("issues", "marked_at");
    await queryInterface.removeColumn("issues", "marked_by_user_id");
    // PostgreSQL enum values cannot be removed safely without recreating types.
  },
};
