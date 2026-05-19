"use strict";

/**
 * Moves closure from event-level to session/schedule-level.
 * - Adds closure fields on event_schedules
 * - Re-links event_closure_media to schedule_id
 * - Removes closure fields from events
 */

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn("event_schedules", "closure_status", {
      type: Sequelize.ENUM("NOT_APPLICABLE", "PENDING_CLOSURE", "CLOSED"),
      allowNull: false,
      defaultValue: "NOT_APPLICABLE",
    });

    await queryInterface.addColumn("event_schedules", "closed_at", {
      type: Sequelize.DATE,
      allowNull: true,
    });

    await queryInterface.addColumn("event_schedules", "closed_by", {
      type: Sequelize.UUID,
      allowNull: true,
      references: { model: "users", key: "user_id" },
      onUpdate: "CASCADE",
      onDelete: "SET NULL",
    });

    await queryInterface.addColumn("event_schedules", "recording_attachment_id", {
      type: Sequelize.UUID,
      allowNull: true,
      references: { model: "attachments", key: "attachment_id" },
      onUpdate: "CASCADE",
      onDelete: "SET NULL",
    });

    try {
      await queryInterface.removeIndex(
        "event_closure_media",
        "event_closure_media_event_id_structure_id_media_type"
      );
    } catch {
      /* index may not exist */
    }
    try {
      await queryInterface.removeIndex(
        "event_closure_media",
        "event_closure_media_event_id"
      );
    } catch {
      /* index may not exist */
    }

    await queryInterface.sequelize.query(`DELETE FROM event_closure_media`);

    await queryInterface.addColumn("event_closure_media", "schedule_id", {
      type: Sequelize.UUID,
      allowNull: false,
      references: { model: "event_schedules", key: "schedule_id" },
      onUpdate: "CASCADE",
      onDelete: "CASCADE",
    });

    await queryInterface.removeColumn("event_closure_media", "event_id");

    await queryInterface.addIndex("event_closure_media", ["schedule_id"]);
    await queryInterface.addIndex("event_closure_media", [
      "schedule_id",
      "structure_id",
      "media_type",
    ]);

    await queryInterface.removeColumn("events", "recording_attachment_id");
    await queryInterface.removeColumn("events", "closed_by");
    await queryInterface.removeColumn("events", "closed_at");
    await queryInterface.removeColumn("events", "closure_status");

    await queryInterface.sequelize.query(
      'DROP TYPE IF EXISTS "enum_events_closure_status";'
    );
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.addColumn("events", "closure_status", {
      type: Sequelize.ENUM("NOT_APPLICABLE", "PENDING_CLOSURE", "CLOSED"),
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

    await queryInterface.addColumn("event_closure_media", "event_id", {
      type: Sequelize.UUID,
      allowNull: true,
      references: { model: "events", key: "event_id" },
      onUpdate: "CASCADE",
      onDelete: "CASCADE",
    });

    await queryInterface.removeColumn("event_closure_media", "schedule_id");

    await queryInterface.removeColumn("event_schedules", "recording_attachment_id");
    await queryInterface.removeColumn("event_schedules", "closed_by");
    await queryInterface.removeColumn("event_schedules", "closed_at");
    await queryInterface.removeColumn("event_schedules", "closure_status");

    await queryInterface.sequelize.query(
      'DROP TYPE IF EXISTS "enum_event_schedules_closure_status";'
    );
  },
};
