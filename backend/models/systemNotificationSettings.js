"use strict";

const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class SystemNotificationSettings extends Model {}

  SystemNotificationSettings.init(
    {
      settings_id: {
        type: DataTypes.UUID,
        primaryKey: true,
        allowNull: false,
      },
      notification_mode: {
        type: DataTypes.STRING(32),
        allowNull: false,
        defaultValue: "EMAIL_ONLY",
      },
      sms_provider: {
        type: DataTypes.STRING(32),
        allowNull: false,
        defaultValue: "MOCK",
      },
      email_provider: {
        type: DataTypes.STRING(32),
        allowNull: false,
        defaultValue: "SMTP",
      },
      email_enabled: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
      sms_enabled: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      updated_at: {
        type: DataTypes.DATE,
        allowNull: false,
      },
    },
    {
      sequelize,
      modelName: "SystemNotificationSettings",
      tableName: "system_notification_settings",
      timestamps: false,
    }
  );

  return SystemNotificationSettings;
};
