"use strict";

/** Complete definition for `issue_attachments`. */
module.exports = {
  tableName: "issue_attachments",
  columns: (Sequelize) => ({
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
  }),
  indexes: async (queryInterface) => {
    await queryInterface.addIndex("issue_attachments", ["issue_id"]);
  },
};
