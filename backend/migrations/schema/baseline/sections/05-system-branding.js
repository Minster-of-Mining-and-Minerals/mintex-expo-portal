"use strict";

const { safeCreateTable, safeAddIndex, tableExists } = require("../../../../utils/migrationHelpers");
const { homeHeroSlidesColumns } = require("../../tables/homeHeroSlides");
const { DEFAULT_BRANDING_COPY } = require("../../../../utils/organizationBranding");

const BRANDING_ROW_ID = "a0000000-0000-4000-8000-000000000001";

async function up(queryInterface, Sequelize) {
  await safeCreateTable(queryInterface, "system_branding", {
    branding_id: {
      type: Sequelize.UUID,
      allowNull: false,
      primaryKey: true,
    },
    primary_hex: {
      type: Sequelize.STRING(16),
      allowNull: false,
      defaultValue: "#d4af37",
    },
    accent_hex: {
      type: Sequelize.STRING(16),
      allowNull: false,
      defaultValue: "#000000",
    },
    logo_attachment_id: {
      type: Sequelize.UUID,
      allowNull: true,
      references: { model: "attachments", key: "attachment_id" },
      onUpdate: "CASCADE",
      onDelete: "SET NULL",
    },
    hero_image_attachment_id: {
      type: Sequelize.UUID,
      allowNull: true,
      references: { model: "attachments", key: "attachment_id" },
      onUpdate: "CASCADE",
      onDelete: "SET NULL",
    },
    hero_slide_interval_seconds: {
      type: Sequelize.INTEGER,
      allowNull: false,
      defaultValue: 6,
    },
    system_name_en: { type: Sequelize.TEXT, allowNull: true },
    system_name_am: { type: Sequelize.TEXT, allowNull: true },
    hero_tagline_en: { type: Sequelize.TEXT, allowNull: true },
    hero_tagline_am: { type: Sequelize.TEXT, allowNull: true },
    hero_badge_en: { type: Sequelize.TEXT, allowNull: true },
    hero_badge_am: { type: Sequelize.TEXT, allowNull: true },
    hero_description_en: { type: Sequelize.TEXT, allowNull: true },
    hero_description_am: { type: Sequelize.TEXT, allowNull: true },
    updated_at: {
      type: Sequelize.DATE,
      allowNull: false,
      defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
    },
  });

  if (await tableExists(queryInterface, "system_branding")) {
    const [existing] = await queryInterface.sequelize.query(
      `SELECT branding_id FROM system_branding WHERE branding_id = :id LIMIT 1`,
      { replacements: { id: BRANDING_ROW_ID } }
    );

    if (!existing.length) {
      await queryInterface.bulkInsert("system_branding", [
        {
          branding_id: BRANDING_ROW_ID,
          primary_hex: "#d4af37",
          accent_hex: "#000000",
          logo_attachment_id: null,
          ...DEFAULT_BRANDING_COPY,
          updated_at: new Date(),
        },
      ]);
    }
  }

  // Home page hero slideshow (image/video slides managed in Settings › Branding)
  await safeCreateTable(queryInterface, "home_hero_slides", homeHeroSlidesColumns(Sequelize));
  await safeAddIndex(queryInterface, "home_hero_slides", ["is_active", "sort_order"], {
    name: "home_hero_slides_active_order_idx",
  });
}

module.exports = { up };
