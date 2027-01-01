"use strict";
const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class SystemBranding extends Model {
    static associate(models) {
      SystemBranding.belongsTo(models.Attachment, {
        foreignKey: "logo_attachment_id",
        as: "logo",
      });
      SystemBranding.belongsTo(models.Attachment, {
        foreignKey: "hero_image_attachment_id",
        as: "heroImage",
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
        defaultValue: "#d4af37",
      },
      accent_hex: {
        type: DataTypes.STRING(16),
        allowNull: false,
        defaultValue: "#000000",
      },
      logo_attachment_id: {
        type: DataTypes.UUID,
        allowNull: true,
      },
      /** Home page hero background image (public site). Null = plain hero. */
      hero_image_attachment_id: {
        type: DataTypes.UUID,
        allowNull: true,
      },
      /** Seconds between hero slides on the home page (videos play to the end). */
      hero_slide_interval_seconds: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 6,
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
      // Public contact details (Help & Contact page, footer). Empty = hidden.
      contact_email: { type: DataTypes.TEXT, allowNull: true },
      contact_phone: { type: DataTypes.TEXT, allowNull: true },
      contact_address_en: { type: DataTypes.TEXT, allowNull: true },
      contact_address_am: { type: DataTypes.TEXT, allowNull: true },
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
