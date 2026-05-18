"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn("events", "closure_status", {
      type: Sequelize.ENUM(
        "NOT_APPLICABLE",
        "PENDING_CLOSURE",
        "CLOSED"
      ),
      allowNull: false,
      defaultValue: "NOT_APPLICABLE",
    });

    await queryInterface.addColumn("events", "closed_at", {
      type: Sequelize.DATE,
      allowNull: true,
    });

    await queryInterface.addColumn("events", "closed_by", {
      type: Sequelize.UUID,
      allowNull: true,
      references: { model: "users", key: "user_id" },
      onUpdate: "CASCADE",
      onDelete: "SET NULL",
    });

    await queryInterface.addColumn("events", "recording_attachment_id", {
      type: Sequelize.UUID,
      allowNull: true,
      references: { model: "attachments", key: "attachment_id" },
      onUpdate: "CASCADE",
      onDelete: "SET NULL",
    });

    await queryInterface.createTable("event_closure_media", {
      event_closure_media_id: {
        type: Sequelize.UUID,
        primaryKey: true,
        allowNull: false,
      },
      event_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: "events", key: "event_id" },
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
        onDelete: "CASCADE",
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
      },
    });

    await queryInterface.addIndex("event_closure_media", ["event_id"]);
    await queryInterface.addIndex("event_closure_media", ["event_id", "structure_id", "media_type"]);
  },

  async down(queryInterface) {
    await queryInterface.dropTable("event_closure_media");
    await queryInterface.removeColumn("events", "recording_attachment_id");
    await queryInterface.removeColumn("events", "closed_by");
    await queryInterface.removeColumn("events", "closed_at");
    await queryInterface.removeColumn("events", "closure_status");
    await queryInterface.sequelize.query(
      'DROP TYPE IF EXISTS "enum_events_closure_status";'
    );
    await queryInterface.sequelize.query(
      'DROP TYPE IF EXISTS "enum_event_closure_media_media_type";'
    );
  },
};
