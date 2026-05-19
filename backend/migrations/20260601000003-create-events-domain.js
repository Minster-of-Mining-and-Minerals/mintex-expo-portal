"use strict";

const { TIMESTAMPS, dropEnumTypes } = require("../utils/migrationHelpers");

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("events", {
      event_id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      structure_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: "structures", key: "structure_id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      title: { type: Sequelize.STRING(255), allowNull: false },
      description: { type: Sequelize.TEXT, allowNull: true },
      is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      created_by: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: "users", key: "user_id" },
        onUpdate: "CASCADE",
        onDelete: "RESTRICT",
      },
      ...TIMESTAMPS(Sequelize),
    });

    await queryInterface.createTable("event_schedules", {
      schedule_id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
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
      title: { type: Sequelize.STRING(255), allowNull: true },
      start_date: { type: Sequelize.DATE, allowNull: false },
      end_date: { type: Sequelize.DATE, allowNull: false },
      check_in_start: { type: Sequelize.DATE, allowNull: true },
      check_in_end: { type: Sequelize.DATE, allowNull: true },
      session_link: { type: Sequelize.STRING(255), allowNull: true },
      status: {
        type: Sequelize.ENUM("UPCOMING", "ONGOING", "COMPLETED", "CANCELLED"),
        allowNull: false,
        defaultValue: "UPCOMING",
      },
      closure_status: {
        type: Sequelize.ENUM("NOT_APPLICABLE", "PENDING_CLOSURE", "CLOSED"),
        allowNull: false,
        defaultValue: "NOT_APPLICABLE",
      },
      closed_at: { type: Sequelize.DATE, allowNull: true },
      closed_by: {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: "users", key: "user_id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
      recording_attachment_id: {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: "attachments", key: "attachment_id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
      allow_late_check_in: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
      late_after_minutes: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 15,
      },
      ...TIMESTAMPS(Sequelize),
    });

    await queryInterface.createTable("event_participants", {
      participant_id: {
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
      schedule_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: "event_schedules", key: "schedule_id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      attendance_code: {
        type: Sequelize.STRING(20),
        allowNull: false,
        unique: true,
      },
      qr_token: { type: Sequelize.TEXT, allowNull: false, unique: true },
      invitation_status: {
        type: Sequelize.ENUM("PENDING", "SENT", "CONFIRMED", "CANCELLED"),
        allowNull: false,
        defaultValue: "PENDING",
      },
      attendance_status: {
        type: Sequelize.ENUM("PRESENT", "ABSENT", "LATE"),
        allowNull: false,
        defaultValue: "ABSENT",
      },
      is_checked_in: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      checked_in_at: { type: Sequelize.DATE, allowNull: true },
      check_in_method: {
        type: Sequelize.ENUM("QR", "MANUAL"),
        allowNull: true,
      },
      ...TIMESTAMPS(Sequelize),
    });

    await queryInterface.addIndex("event_participants", ["user_id", "schedule_id"], {
      unique: true,
      name: "unique_user_schedule",
    });

    await queryInterface.createTable("event_attendances", {
      attendance_id: {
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
      schedule_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: "event_schedules", key: "schedule_id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      attendance_status: {
        type: Sequelize.ENUM("PRESENT", "ABSENT", "LATE"),
        allowNull: false,
        defaultValue: "ABSENT",
      },
      checked_in_at: { type: Sequelize.DATE, allowNull: true },
      check_in_method: {
        type: Sequelize.ENUM("QR", "MANUAL"),
        allowNull: true,
      },
      ...TIMESTAMPS(Sequelize),
    });

    await queryInterface.addIndex(
      "event_attendances",
      ["user_id", "schedule_id"],
      { unique: true, name: "unique_user_schedule_attendance" }
    );

    await queryInterface.createTable("check_in_logs", {
      log_id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      participant_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: "event_participants", key: "participant_id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      scanned_by: {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: "users", key: "user_id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
      scan_type: {
        type: Sequelize.ENUM("QR", "MANUAL"),
        allowNull: false,
      },
      scan_result: {
        type: Sequelize.ENUM("SUCCESS", "FAILED", "INVALID", "ALREADY_USED"),
        allowNull: false,
      },
      scanned_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
      },
      device_info: { type: Sequelize.STRING, allowNull: true },
      ip_address: { type: Sequelize.STRING, allowNull: true },
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable("check_in_logs");
    await queryInterface.dropTable("event_attendances");
    await queryInterface.dropTable("event_participants");
    await queryInterface.dropTable("event_schedules");
    await queryInterface.dropTable("events");

    await dropEnumTypes(queryInterface, [
      "enum_event_schedules_status",
      "enum_event_schedules_closure_status",
      "enum_event_participants_invitation_status",
      "enum_event_participants_attendance_status",
      "enum_event_participants_check_in_method",
      "enum_event_attendances_attendance_status",
      "enum_event_attendances_check_in_method",
      "enum_check_in_logs_scan_type",
      "enum_check_in_logs_scan_result",
    ]);
  },
};
