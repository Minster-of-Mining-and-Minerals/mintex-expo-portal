"use strict";

const {
  safeCreateTable,
  safeAddIndex,
  tableExists,
} = require("../../../../utils/migrationHelpers");

const SETTINGS_ROW_ID = "b0000000-0000-4000-8000-000000000001";

async function up(queryInterface, Sequelize) {
  await safeCreateTable(queryInterface, "system_notification_settings", {
    settings_id: {
      type: Sequelize.UUID,
      allowNull: false,
      primaryKey: true,
    },
    notification_mode: {
      type: Sequelize.STRING(32),
      allowNull: false,
      defaultValue: "EMAIL_ONLY",
    },
    sms_provider: {
      type: Sequelize.STRING(32),
      allowNull: false,
      defaultValue: "SMS_GATEWAY",
    },
    email_provider: {
      type: Sequelize.STRING(32),
      allowNull: false,
      defaultValue: "SMTP",
    },
    email_enabled: {
      type: Sequelize.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
    sms_enabled: {
      type: Sequelize.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    updated_at: {
      type: Sequelize.DATE,
      allowNull: false,
      defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
    },
  });

  if (await tableExists(queryInterface, "system_notification_settings")) {
    const [existing] = await queryInterface.sequelize.query(
      `SELECT settings_id FROM system_notification_settings WHERE settings_id = :id LIMIT 1`,
      { replacements: { id: SETTINGS_ROW_ID } }
    );
    if (!existing.length) {
      await queryInterface.bulkInsert("system_notification_settings", [
        {
          settings_id: SETTINGS_ROW_ID,
          notification_mode: "EMAIL_ONLY",
          sms_provider: "SMS_GATEWAY",
          email_provider: "SMTP",
          email_enabled: true,
          sms_enabled: false,
          updated_at: new Date(),
        },
      ]);
    }
  }

  await safeCreateTable(queryInterface, "notification_logs", {
    log_id: {
      type: Sequelize.UUID,
      allowNull: false,
      primaryKey: true,
    },
    channel: {
      type: Sequelize.STRING(16),
      allowNull: false,
    },
    provider: {
      type: Sequelize.STRING(32),
      allowNull: false,
    },
    recipient: {
      type: Sequelize.STRING(255),
      allowNull: false,
    },
    subject: {
      type: Sequelize.STRING(500),
      allowNull: true,
    },
    message: {
      type: Sequelize.TEXT,
      allowNull: false,
    },
    status: {
      type: Sequelize.STRING(20),
      allowNull: false,
      defaultValue: "PENDING",
    },
    response: {
      type: Sequelize.TEXT,
      allowNull: true,
    },
    request_payload: {
      type: Sequelize.TEXT,
      allowNull: true,
    },
    response_payload: {
      type: Sequelize.TEXT,
      allowNull: true,
    },
    error: {
      type: Sequelize.TEXT,
      allowNull: true,
    },
    notification_type: {
      type: Sequelize.STRING(64),
      allowNull: true,
    },
    created_by: {
      type: Sequelize.UUID,
      allowNull: true,
      references: { model: "users", key: "user_id" },
      onUpdate: "CASCADE",
      onDelete: "SET NULL",
    },
    sent_at: {
      type: Sequelize.DATE,
      allowNull: true,
    },
    created_at: {
      type: Sequelize.DATE,
      allowNull: false,
      defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
    },
    updated_at: {
      type: Sequelize.DATE,
      allowNull: false,
      defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
    },
  });

  await safeAddIndex(queryInterface, "notification_logs", ["channel"], {
    name: "idx_notification_logs_channel",
  });
  await safeAddIndex(queryInterface, "notification_logs", ["status"], {
    name: "idx_notification_logs_status",
  });
  await safeAddIndex(queryInterface, "notification_logs", ["created_at"], {
    name: "idx_notification_logs_created_at",
  });
}

module.exports = { up };
