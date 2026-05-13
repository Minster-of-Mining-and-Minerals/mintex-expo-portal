"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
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
      attendance_code: {
        type: Sequelize.STRING(20),
        allowNull: false,
        unique: true,
      },
      qr_token: {
        type: Sequelize.TEXT,
        allowNull: false,
        unique: true,
      },
      invitation_status: {
        type: Sequelize.ENUM("PENDING", "SENT", "CONFIRMED", "CANCELLED"),
        defaultValue: "PENDING",
        allowNull: false,
      },
      attendance_status: {
        type: Sequelize.ENUM("PRESENT", "ABSENT", "LATE"),
        defaultValue: "ABSENT",
        allowNull: false,
      },
      is_checked_in: {
        type: Sequelize.BOOLEAN,
        defaultValue: false,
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

    // Unique constraint on user_id + schedule_id
    await queryInterface.addIndex("event_participants", ["user_id", "schedule_id"], {
      unique: true,
      name: "unique_user_schedule",
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable("event_participants");
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_event_participants_invitation_status";');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_event_participants_attendance_status";');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_event_participants_check_in_method";');
  },
};
