"use strict";

const {
  TIMESTAMPS,
  safeCreateTable,
  safeAddIndex,
} = require("../../../../utils/migrationHelpers");
const { createTable } = require("../../tableRunner");
const eventParticipants = require("../../tables/eventParticipants");

async function up(queryInterface, Sequelize) {
  await safeCreateTable(queryInterface, "events", {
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

  await safeCreateTable(queryInterface, "event_schedules", {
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
    topic: { type: Sequelize.STRING(255), allowNull: false, defaultValue: "General Session" },
    presenter: { type: Sequelize.STRING(255), allowNull: false },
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

  await createTable(queryInterface, Sequelize, eventParticipants);

  await safeCreateTable(queryInterface, "event_attendances", {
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

  await safeAddIndex(
    queryInterface,
    "event_attendances",
    ["user_id", "schedule_id"],
    { unique: true, name: "uq_event_attendances_user_id_schedule_id" }
  );

  await safeCreateTable(queryInterface, "check_in_logs", {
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
}

module.exports = { up };
