"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const table = "notification_logs";
    
    await queryInterface.addColumn(table, "provider_message_id", {
      type: Sequelize.STRING(255),
      allowNull: true,
    });
    
    await queryInterface.addColumn(table, "provider_status", {
      type: Sequelize.STRING(100),
      allowNull: true,
    });
    
    await queryInterface.addColumn(table, "provider_error_code", {
      type: Sequelize.STRING(100),
      allowNull: true,
    });
    
    await queryInterface.addColumn(table, "provider_error_message", {
      type: Sequelize.TEXT,
      allowNull: true,
    });
    
    await queryInterface.addColumn(table, "retry_count", {
      type: Sequelize.INTEGER,
      allowNull: false,
      defaultValue: 0,
    });
    
    await queryInterface.addColumn(table, "last_attempt_at", {
      type: Sequelize.DATE,
      allowNull: true,
    });
    
    await queryInterface.addColumn(table, "submitted_at", {
      type: Sequelize.DATE,
      allowNull: true,
    });
    
    await queryInterface.addColumn(table, "failed_at", {
      type: Sequelize.DATE,
      allowNull: true,
    });
  },

  async down(queryInterface, Sequelize) {
    const table = "notification_logs";
    await queryInterface.removeColumn(table, "provider_message_id");
    await queryInterface.removeColumn(table, "provider_status");
    await queryInterface.removeColumn(table, "provider_error_code");
    await queryInterface.removeColumn(table, "provider_error_message");
    await queryInterface.removeColumn(table, "retry_count");
    await queryInterface.removeColumn(table, "last_attempt_at");
    await queryInterface.removeColumn(table, "submitted_at");
    await queryInterface.removeColumn(table, "failed_at");
  }
};
