"use strict";

const { safeAddColumn } = require("../../../../utils/migrationHelpers");

async function up(queryInterface, Sequelize) {
  await safeAddColumn(queryInterface, "event_schedules", "publication_status", {
    type: Sequelize.STRING(16),
    allowNull: false,
    defaultValue: "PUBLISHED",
  });

  await safeAddColumn(queryInterface, "event_schedules", "published_at", {
    type: Sequelize.DATE,
    allowNull: true,
  });

  await safeAddColumn(queryInterface, "event_schedules", "published_by", {
    type: Sequelize.UUID,
    allowNull: true,
    references: { model: "users", key: "user_id" },
    onUpdate: "CASCADE",
    onDelete: "SET NULL",
  });
}

module.exports = { up };
