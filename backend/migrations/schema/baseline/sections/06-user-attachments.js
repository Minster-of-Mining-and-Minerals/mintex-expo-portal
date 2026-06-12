"use strict";

const { safeCreateTable, safeAddIndex } = require("../../../../utils/migrationHelpers");

async function up(queryInterface, Sequelize) {
  await safeCreateTable(queryInterface, "user_attachments", {
    user_attachment_id: {
      type: Sequelize.UUID,
      defaultValue: Sequelize.UUIDV4,
      primaryKey: true,
      allowNull: false,
    },
    user_id: {
      type: Sequelize.UUID,
      allowNull: false,
      references: { model: "users", key: "user_id" },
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
    purpose: {
      type: Sequelize.STRING(50),
      allowNull: false,
      defaultValue: "profile",
    },
    created_at: {
      type: Sequelize.DATE,
      allowNull: false,
      defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
    },
  });

  await safeAddIndex(queryInterface, "user_attachments", ["user_id"], {
    name: "idx_user_attachments_user_id",
  });
  await safeAddIndex(queryInterface, "user_attachments", ["attachment_id"], {
    name: "idx_user_attachments_attachment_id",
  });
  await safeAddIndex(queryInterface, "user_attachments", ["user_id", "purpose"], {
    unique: true,
    name: "uq_user_attachments_user_id_purpose",
  });
}

module.exports = { up };
