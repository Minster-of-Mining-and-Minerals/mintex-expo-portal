"use strict";

const { TIMESTAMPS, dropEnumTypes } = require("../utils/migrationHelpers");

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("issue_priorities", {
      priority_id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      name: { type: Sequelize.STRING(120), allowNull: false },
      code: { type: Sequelize.STRING(60), allowNull: false, unique: true },
      color: { type: Sequelize.STRING(32), allowNull: false, defaultValue: "#64748b" },
      description: { type: Sequelize.TEXT, allowNull: true },
      escalation_mode: {
        type: Sequelize.ENUM(
          "NORMAL_FLOW",
          "DIRECT_TO_PARENT",
          "DIRECT_TO_TOP_DEPARTMENT",
          "DIRECT_TO_TOP_STRUCTURE",
          "DIRECT_TO_SPECIFIC_DEPARTMENT",
          "DIRECT_TO_SPECIFIC_STRUCTURE"
        ),
        allowNull: false,
        defaultValue: "NORMAL_FLOW",
      },
      auto_escalate_enabled: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      target_structure_id: {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: "structures", key: "structure_id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
      target_department_id: {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: "departments", key: "department_id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
      max_department_levels_to_skip: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      max_structure_levels_to_skip: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      sla_hours: { type: Sequelize.INTEGER, allowNull: true },
      auto_escalate_after_hours: { type: Sequelize.INTEGER, allowNull: true },
      require_approval_before_close: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      require_top_department_review: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      require_structure_admin_approval: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      sort_order: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      created_by: {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: "users", key: "user_id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
      ...TIMESTAMPS(Sequelize),
    });

    await queryInterface.addIndex("issue_priorities", ["is_active", "sort_order"]);
  },

  async down(queryInterface) {
    await queryInterface.dropTable("issue_priorities");
    await dropEnumTypes(queryInterface, ["enum_issue_priorities_escalation_mode"]);
  },
};
