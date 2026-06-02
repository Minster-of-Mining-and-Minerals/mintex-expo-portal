"use strict";

/** Complete definition for `issue_escalations`. */
module.exports = {
  tableName: "issue_escalations",
  enumTypes: ["enum_issue_escalations_direction"],
  columns: (Sequelize) => ({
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
  }),
  indexes: async (queryInterface) => {
    await queryInterface.addIndex("issue_escalations", ["issue_id"]);
  },
};
