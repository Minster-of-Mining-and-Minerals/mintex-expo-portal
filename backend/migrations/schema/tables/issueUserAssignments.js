"use strict";

const { TIMESTAMPS } = require("../../../utils/migrationHelpers");

/** Complete definition for `issue_user_assignments`. */
module.exports = {
  tableName: "issue_user_assignments",
  columns: (Sequelize) => ({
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
  }),
  indexes: async (queryInterface) => {
    await queryInterface.addIndex("issue_user_assignments", ["issue_id"]);
    await queryInterface.addIndex("issue_user_assignments", ["user_id"]);
  },
  constraints: async (queryInterface) => {
    await queryInterface.addConstraint("issue_user_assignments", {
      fields: ["issue_id", "user_id"],
      type: "unique",
      name: "issue_user_assignments_issue_id_user_id_unique",
    });
  },
};
