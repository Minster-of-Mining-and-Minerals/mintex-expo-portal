"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn("notification_logs", "request_payload", {
      type: Sequelize.TEXT,
      allowNull: true,
    });
    await queryInterface.addColumn("notification_logs", "response_payload", {
      type: Sequelize.TEXT,
      allowNull: true,
    });

    await queryInterface.sequelize.query(`
      UPDATE system_notification_settings
      SET sms_provider = 'SMS_GATEWAY', updated_at = NOW()
      WHERE sms_provider IN ('MOCK', 'TWILIO', 'ETHIO_TELECOM', 'INFOBIP')
    `);
  },

  async down(queryInterface) {
    await queryInterface.removeColumn("notification_logs", "response_payload");
    await queryInterface.removeColumn("notification_logs", "request_payload");
  },
};
