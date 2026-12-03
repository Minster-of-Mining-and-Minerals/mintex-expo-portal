"use strict";
const { Model } = require("sequelize");

/** A slide of the public home page hero (image or video), managed in Settings › Branding. */
module.exports = (sequelize, DataTypes) => {
  class HomeHeroSlide extends Model {
    static associate(models) {
      HomeHeroSlide.belongsTo(models.Attachment, {
        foreignKey: "media_attachment_id",
        as: "media",
      });
    }
  }

  // A new object per column: Sequelize writes the column name into it, so sharing one
  // object made every text field map to the same column.
  const text = () => ({ type: DataTypes.TEXT, allowNull: true });

  HomeHeroSlide.init(
    {
      slide_id: {
        type: DataTypes.UUID,
        primaryKey: true,
        defaultValue: DataTypes.UUIDV4,
      },
      media_type: {
        type: DataTypes.STRING(16),
        allowNull: false,
        defaultValue: "IMAGE",
        validate: { isIn: [["IMAGE", "VIDEO"]] },
      },
      media_attachment_id: { type: DataTypes.UUID, allowNull: true },
      title_size: {
        type: DataTypes.STRING(4),
        allowNull: false,
        defaultValue: "LG",
        validate: { isIn: [["SM", "MD", "LG", "XL"]] },
      },
      badge_en: text(),
      badge_am: text(),
      title_en: text(),
      title_am: text(),
      highlight_en: text(),
      highlight_am: text(),
      description_en: text(),
      description_am: text(),
      primary_label_en: text(),
      primary_label_am: text(),
      primary_url: { type: DataTypes.STRING(500), allowNull: true },
      secondary_label_en: text(),
      secondary_label_am: text(),
      secondary_url: { type: DataTypes.STRING(500), allowNull: true },
      sort_order: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
      is_active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
      created_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
      updated_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    },
    {
      sequelize,
      modelName: "HomeHeroSlide",
      tableName: "home_hero_slides",
      timestamps: false,
      underscored: true,
    }
  );

  return HomeHeroSlide;
};
