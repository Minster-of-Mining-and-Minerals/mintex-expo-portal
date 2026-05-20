"use strict";

const { TIMESTAMPS, dropEnumTypes } = require("../utils/migrationHelpers");

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("issues", {
      issue_id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      title: { type: Sequelize.STRING(500), allowNull: false },
      reason: { type: Sequelize.TEXT, allowNull: false },
      description: { type: Sequelize.TEXT, allowNull: false },
      requested_action: { type: Sequelize.TEXT, allowNull: false },
      structure_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: "structures", key: "structure_id" },
        onUpdate: "CASCADE",
        onDelete: "RESTRICT",
      },
      department_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: "departments", key: "department_id" },
        onUpdate: "CASCADE",
        onDelete: "RESTRICT",
      },
      raised_by_user_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: "users", key: "user_id" },
        onUpdate: "CASCADE",
        onDelete: "RESTRICT",
      },
      current_assigned_department_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: "departments", key: "department_id" },
        onUpdate: "CASCADE",
        onDelete: "RESTRICT",
      },
      current_assigned_structure_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: "structures", key: "structure_id" },
        onUpdate: "CASCADE",
        onDelete: "RESTRICT",
      },
      priority_id: {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: "issue_priorities", key: "priority_id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
      status: {
        type: Sequelize.ENUM(
          "OPEN",
          "IN_PROGRESS",
          "ASSIGNED",
          "ESCALATED",
          "RESOLVED",
          "REOPENED",
          "CLOSED"
        ),
        allowNull: false,
        defaultValue: "OPEN",
      },
      sla_due_at: { type: Sequelize.DATE, allowNull: true },
      escalation_rule_snapshot: { type: Sequelize.JSONB, allowNull: true },
      closed_at: { type: Sequelize.DATE, allowNull: true },
      closed_by: {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: "users", key: "user_id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
      last_escalated_at: { type: Sequelize.DATE, allowNull: true },
      ...TIMESTAMPS(Sequelize),
    });

    await queryInterface.addIndex("issues", ["structure_id"]);
    await queryInterface.addIndex("issues", ["department_id"]);
    await queryInterface.addIndex("issues", ["current_assigned_department_id"]);
    await queryInterface.addIndex("issues", ["current_assigned_structure_id"]);
    await queryInterface.addIndex("issues", ["raised_by_user_id"]);
    await queryInterface.addIndex("issues", ["status"]);
    await queryInterface.addIndex("issues", ["priority_id"]);
    await queryInterface.addIndex("issues", ["sla_due_at"]);

    await queryInterface.createTable("issue_attachments", {
      issue_attachment_id: {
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
      attachment_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: "attachments", key: "attachment_id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      uploaded_by: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: "users", key: "user_id" },
        onUpdate: "CASCADE",
        onDelete: "RESTRICT",
      },
      purpose: {
        type: Sequelize.STRING(50),
        allowNull: false,
        defaultValue: "issue",
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
      },
    });
    await queryInterface.addIndex("issue_attachments", ["issue_id"]);

    await queryInterface.createTable("issue_escalations", {
      escalation_id: {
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
      from_structure_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: "structures", key: "structure_id" },
        onUpdate: "CASCADE",
        onDelete: "RESTRICT",
      },
      to_structure_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: "structures", key: "structure_id" },
        onUpdate: "CASCADE",
        onDelete: "RESTRICT",
      },
      from_department_id: {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: "departments", key: "department_id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
      to_department_id: {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: "departments", key: "department_id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
      escalated_by: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: "users", key: "user_id" },
        onUpdate: "CASCADE",
        onDelete: "RESTRICT",
      },
      escalation_reason: { type: Sequelize.TEXT, allowNull: false },
      note: { type: Sequelize.TEXT, allowNull: true },
      direction: {
        type: Sequelize.ENUM("UP", "DOWN", "ASSIGN", "AUTO"),
        allowNull: false,
        defaultValue: "UP",
      },
      is_automatic: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      rule_snapshot: { type: Sequelize.JSONB, allowNull: true },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
      },
    });
    await queryInterface.addIndex("issue_escalations", ["issue_id"]);

    await queryInterface.createTable("issue_escalation_attachments", {
      escalation_attachment_id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      escalation_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: "issue_escalations", key: "escalation_id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      attachment_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: "attachments", key: "attachment_id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      uploaded_by: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: "users", key: "user_id" },
        onUpdate: "CASCADE",
        onDelete: "RESTRICT",
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
      },
    });
    await queryInterface.addIndex("issue_escalation_attachments", ["escalation_id"]);

    await queryInterface.createTable("issue_resolutions", {
      resolution_id: {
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
      resolved_by: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: "users", key: "user_id" },
        onUpdate: "CASCADE",
        onDelete: "RESTRICT",
      },
      action_taken: { type: Sequelize.TEXT, allowNull: false },
      note: { type: Sequelize.TEXT, allowNull: true },
      resolved_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
      },
    });
    await queryInterface.addIndex("issue_resolutions", ["issue_id"]);

    await queryInterface.createTable("issue_resolution_attachments", {
      resolution_attachment_id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      resolution_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: "issue_resolutions", key: "resolution_id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      attachment_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: "attachments", key: "attachment_id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      uploaded_by: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: "users", key: "user_id" },
        onUpdate: "CASCADE",
        onDelete: "RESTRICT",
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
      },
    });
    await queryInterface.addIndex("issue_resolution_attachments", ["resolution_id"]);

    await queryInterface.createTable("issue_activity_logs", {
      activity_id: {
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
      action: {
        type: Sequelize.ENUM(
          "CREATED",
          "ASSIGNED",
          "ESCALATED",
          "RESOLVED",
          "REOPENED",
          "CLOSED",
          "STATUS_CHANGED",
          "COMMENT"
        ),
        allowNull: false,
      },
      actor_user_id: {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: "users", key: "user_id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
      from_department_id: {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: "departments", key: "department_id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
      to_department_id: {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: "departments", key: "department_id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
      from_structure_id: {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: "structures", key: "structure_id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
      to_structure_id: {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: "structures", key: "structure_id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
      previous_status: { type: Sequelize.STRING(50), allowNull: true },
      new_status: { type: Sequelize.STRING(50), allowNull: true },
      note: { type: Sequelize.TEXT, allowNull: true },
      metadata: { type: Sequelize.JSONB, allowNull: true },
      is_automatic: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
      },
    });
    await queryInterface.addIndex("issue_activity_logs", ["issue_id", "created_at"]);
  },

  async down(queryInterface) {
    await queryInterface.dropTable("issue_activity_logs");
    await queryInterface.dropTable("issue_resolution_attachments");
    await queryInterface.dropTable("issue_resolutions");
    await queryInterface.dropTable("issue_escalation_attachments");
    await queryInterface.dropTable("issue_escalations");
    await queryInterface.dropTable("issue_attachments");
    await queryInterface.dropTable("issues");
    await dropEnumTypes(queryInterface, [
      "enum_issues_status",
      "enum_issue_escalations_direction",
      "enum_issue_activity_logs_action",
    ]);
  },
};
