"use strict";

const { safeCreateTable, safeAddIndex } = require("../../../../utils/migrationHelpers");

async function up(queryInterface, Sequelize) {
  await safeCreateTable(queryInterface, "event_closure_media", {
    event_closure_media_id: {
      type: Sequelize.UUID,
      defaultValue: Sequelize.UUIDV4,
      primaryKey: true,
      allowNull: false,
    },
    schedule_id: {
      type: Sequelize.UUID,
      allowNull: false,
      references: { model: "event_schedules", key: "schedule_id" },
      onUpdate: "CASCADE",
      onDelete: "CASCADE",
    },
    structure_id: {
      type: Sequelize.UUID,
      allowNull: true,
      references: { model: "structures", key: "structure_id" },
      onUpdate: "CASCADE",
      onDelete: "CASCADE",
    },
    media_type: {
      type: Sequelize.ENUM("RECORDING", "SESSION_PHOTO"),
      allowNull: false,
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

  await safeAddIndex(queryInterface, "event_closure_media", ["schedule_id"], {
    name: "idx_event_closure_media_schedule_id",
  });
  await safeAddIndex(
    queryInterface,
    "event_closure_media",
    ["schedule_id", "structure_id", "media_type"],
    { name: "idx_event_closure_media_schedule_structure_type" }
  );
}

module.exports = { up };
