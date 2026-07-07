"use strict";

const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class SystemPortalSettings extends Model {}

  SystemPortalSettings.init(
    {
      settings_id: {
        type: DataTypes.UUID,
        primaryKey: true,
        allowNull: false,
      },
      past_event_registration_enabled: {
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
      modelName: "SystemPortalSettings",
      tableName: "system_portal_settings",
      timestamps: false,
    }
  );

  return SystemPortalSettings;
};
