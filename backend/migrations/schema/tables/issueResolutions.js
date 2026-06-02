"use strict";

module.exports = {
  tableName: "issue_resolutions",
  columns: (Sequelize) => ({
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
  }),
  indexes: async (queryInterface) => {
    await queryInterface.addIndex("issue_resolutions", ["issue_id"]);
  },
};
