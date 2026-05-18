"use strict";
const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class SystemBranding extends Model {
    static associate(models) {
      SystemBranding.belongsTo(models.Attachment, {
        foreignKey: "logo_attachment_id",
        as: "logo",
      });
    }
  }

  SystemBranding.init(
    {
      branding_id: {
        type: DataTypes.UUID,
        primaryKey: true,
      },
      primary_hex: {
        type: DataTypes.STRING(16),
        allowNull: false,
        defaultValue: "#0f172a",
      },
      accent_hex: {
        type: DataTypes.STRING(16),
        allowNull: false,
        defaultValue: "#1d4ed8",
      },
      logo_attachment_id: {
        type: DataTypes.UUID,
        allowNull: true,
      },
      system_name_en: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      system_name_am: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      hero_tagline_en: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      hero_tagline_am: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      hero_badge_en: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      hero_badge_am: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      hero_description_en: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      hero_description_am: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      updated_at: {
        type: DataTypes.DATE,
        allowNull: false,
      },
    },
    {
      sequelize,
      modelName: "SystemBranding",
      tableName: "system_branding",
      timestamps: false,
      underscored: true,
    }
  );

  return SystemBranding;
};
