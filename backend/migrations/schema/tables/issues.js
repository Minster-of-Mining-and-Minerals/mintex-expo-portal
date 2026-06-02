"use strict";

const { TIMESTAMPS } = require("../../../utils/migrationHelpers");

/** Complete definition for `issues` (aligned with models/issue/issue.js). */
module.exports = {
  tableName: "issues",
  enumTypes: ["enum_issues_status"],
  columns: (Sequelize) => ({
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
        "CLOSED",
        "PENDING"
      ),
      allowNull: false,
      defaultValue: "OPEN",
    },
    marked_by_user_id: {
      type: Sequelize.UUID,
      allowNull: true,
      references: { model: "users", key: "user_id" },
      onUpdate: "CASCADE",
      onDelete: "SET NULL",
    },
    marked_at: { type: Sequelize.DATE, allowNull: true },
    status_before_mark: { type: Sequelize.STRING(50), allowNull: true },
    assigned_to_user_id: {
      type: Sequelize.UUID,
      allowNull: true,
      references: { model: "users", key: "user_id" },
      onUpdate: "CASCADE",
      onDelete: "SET NULL",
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
  }),
  indexes: async (queryInterface) => {
    await queryInterface.addIndex("issues", ["structure_id"]);
    await queryInterface.addIndex("issues", ["department_id"]);
    await queryInterface.addIndex("issues", ["current_assigned_department_id"]);
    await queryInterface.addIndex("issues", ["current_assigned_structure_id"]);
    await queryInterface.addIndex("issues", ["raised_by_user_id"]);
    await queryInterface.addIndex("issues", ["marked_by_user_id"]);
    await queryInterface.addIndex("issues", ["assigned_to_user_id"]);
    await queryInterface.addIndex("issues", ["status"]);
    await queryInterface.addIndex("issues", ["priority_id"]);
    await queryInterface.addIndex("issues", ["sla_due_at"]);
  },
};
