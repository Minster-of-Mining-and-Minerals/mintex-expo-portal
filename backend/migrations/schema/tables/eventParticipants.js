"use strict";

const { TIMESTAMPS } = require("../../../utils/migrationHelpers");

/** Complete definition for `event_participants` (includes absence permission columns). */
module.exports = {
  tableName: "event_participants",
  enumTypes: [
    "enum_event_participants_invitation_status",
    "enum_event_participants_attendance_status",
    "enum_event_participants_check_in_method",
  ],
  columns: (Sequelize) => ({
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
    // FK to attendance_permission_categories is added in migration 07 (table order).
    absence_permission_category_id: {
      type: Sequelize.UUID,
      allowNull: true,
    },
    absence_permission_description: { type: Sequelize.TEXT, allowNull: true },
    absence_permission_granted_by: {
      type: Sequelize.UUID,
      allowNull: true,
      references: { model: "users", key: "user_id" },
      onUpdate: "CASCADE",
      onDelete: "SET NULL",
    },
    absence_permission_granted_at: { type: Sequelize.DATE, allowNull: true },
    ...TIMESTAMPS(Sequelize),
  }),
  indexes: async (queryInterface) => {
    await queryInterface.addIndex("event_participants", ["user_id", "schedule_id"], {
      unique: true,
      name: "unique_user_schedule",
    });
  },
};

/** Applied after `attendance_permission_categories` exists (migration 07). */
const {
  safeAddConstraint,
  safeRemoveConstraint,
} = require("../../../utils/migrationHelpers");

module.exports.absenceCategoryForeignKey = {
  async up(queryInterface) {
    await safeAddConstraint(queryInterface, "event_participants", {
      fields: ["absence_permission_category_id"],
      type: "foreign key",
      name: "event_participants_absence_category_id_fkey",
      references: {
        table: "attendance_permission_categories",
        field: "category_id",
      },
      onUpdate: "CASCADE",
      onDelete: "SET NULL",
    });
  },
  async down(queryInterface) {
    await safeRemoveConstraint(
      queryInterface,
      "event_participants",
      "event_participants_absence_category_id_fkey"
    );
  },
};
