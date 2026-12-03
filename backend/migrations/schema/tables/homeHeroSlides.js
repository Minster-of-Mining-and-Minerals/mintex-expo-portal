"use strict";

/**
 * home_hero_slides: slides of the public home page hero (image or video),
 * each with its own texts and two optional buttons, in English and Amharic.
 * Shared by the forward migration and the baseline section so both agree.
 */
function homeHeroSlidesColumns(Sequelize) {
  // A new object per column: Sequelize writes the column name into it, so sharing one
  // object made every text field map to the same column.
  const text = () => ({ type: Sequelize.TEXT, allowNull: true });
  return {
    slide_id: {
      type: Sequelize.UUID,
      allowNull: false,
      primaryKey: true,
      defaultValue: Sequelize.UUIDV4,
    },
    media_type: {
      type: Sequelize.STRING(16),
      allowNull: false,
      defaultValue: "IMAGE", // IMAGE | VIDEO
    },
    media_attachment_id: {
      type: Sequelize.UUID,
      allowNull: true,
      references: { model: "attachments", key: "attachment_id" },
      onUpdate: "CASCADE",
      onDelete: "SET NULL",
    },
    title_size: { type: Sequelize.STRING(4), allowNull: false, defaultValue: "LG" }, // SM | MD | LG | XL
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
    primary_url: { type: Sequelize.STRING(500), allowNull: true },
    secondary_label_en: text(),
    secondary_label_am: text(),
    secondary_url: { type: Sequelize.STRING(500), allowNull: true },
    sort_order: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
    is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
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
  };
}

module.exports = { homeHeroSlidesColumns };
