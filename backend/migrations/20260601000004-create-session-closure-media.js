"use strict";

const { dropEnumTypes } = require("../utils/migrationHelpers");

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("event_closure_media", {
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

    await queryInterface.addIndex("event_closure_media", ["schedule_id"]);
    await queryInterface.addIndex("event_closure_media", [
      "schedule_id",
      "structure_id",
      "media_type",
    ]);
  },

  async down(queryInterface) {
    await queryInterface.dropTable("event_closure_media");
    await dropEnumTypes(queryInterface, ["enum_event_closure_media_media_type"]);
  },
};
