"use strict";

const {
  TIMESTAMPS,
  safeCreateTable,
  safeAddIndex,
} = require("../../../../utils/migrationHelpers");

async function up(queryInterface, Sequelize) {
  await safeCreateTable(queryInterface, "notifications", {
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

  await safeAddIndex(queryInterface, "notifications", ["recipient_id", "recipient_type"], {
    name: "idx_notifications_recipient",
  });
  await safeAddIndex(queryInterface, "notifications", ["is_read"], {
    name: "idx_notifications_is_read",
  });
}

module.exports = { up };
