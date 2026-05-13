"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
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
        references: {
          model: "events",
          key: "event_id",
        },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      title: {
        type: Sequelize.STRING(255),
        allowNull: true,
      },
      start_date: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      end_date: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      check_in_start: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      check_in_end: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      location: {
        type: Sequelize.STRING(255),
        allowNull: true,
      },
      status: {
        type: Sequelize.ENUM("UPCOMING", "ONGOING", "COMPLETED", "CANCELLED"),
        defaultValue: "UPCOMING",
        allowNull: false,
      },
      allow_late_check_in: {
        type: Sequelize.BOOLEAN,
        defaultValue: true,
        allowNull: false,
      },
      late_after_minutes: {
        type: Sequelize.INTEGER,
        defaultValue: 15,
        allowNull: false,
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
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable("event_schedules");
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_event_schedules_status";');
  },
};
