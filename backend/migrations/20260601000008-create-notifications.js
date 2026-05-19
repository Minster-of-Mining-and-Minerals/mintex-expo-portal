"use strict";

const { TIMESTAMPS } = require("../utils/migrationHelpers");

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("notifications", {
      notification_id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      recipient_id: { type: Sequelize.UUID, allowNull: false },
      recipient_type: { type: Sequelize.STRING(50), allowNull: false },
      title: { type: Sequelize.STRING(255), allowNull: false },
      message: { type: Sequelize.TEXT, allowNull: false },
      related_entity_type: { type: Sequelize.STRING(50), allowNull: true },
      related_entity_id: { type: Sequelize.UUID, allowNull: true },
      is_read: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      ...TIMESTAMPS(Sequelize),
    });

    await queryInterface.addIndex("notifications", ["recipient_id", "recipient_type"]);
    await queryInterface.addIndex("notifications", ["is_read"]);
  },

  async down(queryInterface) {
    await queryInterface.dropTable("notifications");
  },
};
