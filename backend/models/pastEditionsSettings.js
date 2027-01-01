"use strict";
const { Model } = require("sequelize");

/** Single row (settings_id = 1): content of the home page "Previous editions" section. */
module.exports = (sequelize, DataTypes) => {
  class PastEditionsSettings extends Model {}

  PastEditionsSettings.init(
    {
      settings_id: { type: DataTypes.INTEGER, primaryKey: true, defaultValue: 1 },
      video_url: { type: DataTypes.STRING(500), allowNull: true },
      poster_url: { type: DataTypes.STRING(500), allowNull: true },
      watch_url: { type: DataTypes.STRING(500), allowNull: true },
      watch_label: { type: DataTypes.STRING(80), allowNull: true },
      figure_value: { type: DataTypes.STRING(12), allowNull: true },
      figure_label: { type: DataTypes.STRING(60), allowNull: true },
      intro_text: { type: DataTypes.STRING(400), allowNull: true },
      updated_by: { type: DataTypes.UUID, allowNull: true },
    },
    {
      sequelize,
      modelName: "PastEditionsSettings",
      tableName: "past_editions_settings",
      timestamps: true,
      underscored: true,
      createdAt: "created_at",
      updatedAt: "updated_at",
    }
  );

  return PastEditionsSettings;
};
