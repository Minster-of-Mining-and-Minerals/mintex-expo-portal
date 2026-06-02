"use strict";

const { TIMESTAMPS } = require("../utils/migrationHelpers");

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("issue_user_assignments", {
      issue_user_assignment_id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      issue_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: "issues", key: "issue_id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      user_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: "users", key: "user_id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      assigned_by: {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: "users", key: "user_id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
      note: { type: Sequelize.TEXT, allowNull: true },
      ...TIMESTAMPS(Sequelize),
    });

    await queryInterface.addIndex("issue_user_assignments", ["issue_id"]);
    await queryInterface.addIndex("issue_user_assignments", ["user_id"]);
    await queryInterface.addConstraint("issue_user_assignments", {
      fields: ["issue_id", "user_id"],
      type: "unique",
      name: "issue_user_assignments_issue_id_user_id_unique",
    });

    await queryInterface.sequelize.query(`
      INSERT INTO issue_user_assignments (issue_user_assignment_id, issue_id, user_id, created_at, updated_at)
      SELECT gen_random_uuid(), issue_id, assigned_to_user_id, NOW(), NOW()
      FROM issues
      WHERE assigned_to_user_id IS NOT NULL
      ON CONFLICT (issue_id, user_id) DO NOTHING;
    `);
  },

  async down(queryInterface) {
    await queryInterface.dropTable("issue_user_assignments");
  },
};
