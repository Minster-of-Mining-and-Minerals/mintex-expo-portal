"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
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
        references: {
          model: "event_participants",
          key: "participant_id",
        },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      scanned_by: {
        type: Sequelize.UUID,
        allowNull: true,
        references: {
          model: "users",
          key: "user_id",
        },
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
        defaultValue: Sequelize.fn("NOW"),
      },
      device_info: {
        type: Sequelize.STRING(255),
        allowNull: true,
      },
      ip_address: {
        type: Sequelize.STRING(45),
        allowNull: true,
      },
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable("check_in_logs");
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_check_in_logs_scan_type";');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_check_in_logs_scan_result";');
  },
};
