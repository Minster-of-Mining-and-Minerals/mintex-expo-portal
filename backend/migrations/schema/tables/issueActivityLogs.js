"use strict";

/** Complete definition for `issue_activity_logs` (all action enum values). */
module.exports = {
  tableName: "issue_activity_logs",
  enumTypes: ["enum_issue_activity_logs_action"],
  columns: (Sequelize) => ({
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
        "COMMENT",
        "MARKED",
        "RELEASED",
        "ASSIGNED_TO_USER",
        "USER_UNASSIGNED",
        "DEPARTMENT_UNASSIGNED"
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
  }),
  indexes: async (queryInterface) => {
    await queryInterface.addIndex("issue_activity_logs", ["issue_id", "created_at"]);
  },
};
