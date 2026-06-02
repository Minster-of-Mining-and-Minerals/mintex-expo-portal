"use strict";

module.exports = {
  tableName: "issue_resolution_attachments",
  columns: (Sequelize) => ({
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
  }),
  indexes: async (queryInterface) => {
    await queryInterface.addIndex("issue_resolution_attachments", ["resolution_id"]);
  },
};
