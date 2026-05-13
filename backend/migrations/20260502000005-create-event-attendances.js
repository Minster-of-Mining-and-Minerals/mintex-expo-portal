"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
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
        references: {
          model: "users",
          key: "user_id",
        },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      schedule_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: "event_schedules",
          key: "schedule_id",
        },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      attendance_status: {
        type: Sequelize.ENUM("PRESENT", "ABSENT", "LATE"),
        defaultValue: "ABSENT",
        allowNull: false,
      },
      checked_in_at: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      check_in_method: {
        type: Sequelize.ENUM("QR", "MANUAL"),
        allowNull: true,
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn("NOW"),
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn("NOW"),
      },
    });

    // Unique constraint: one attendance record per user per schedule
    await queryInterface.addIndex("event_attendances", ["user_id", "schedule_id"], {
      unique: true,
      name: "unique_user_schedule_attendance",
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable("event_attendances");
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_event_attendances_attendance_status";');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_event_attendances_check_in_method";');
  },
};
