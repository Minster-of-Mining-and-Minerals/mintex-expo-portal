"use strict";

const { DEFAULT_BRANDING_COPY } = require("../utils/organizationBranding");
const BRANDING_ROW_ID = "a0000000-0000-4000-8000-000000000001";

module.exports = {
  async up(queryInterface, Sequelize) {
    const now = new Date();
    await queryInterface.sequelize.query(
      `UPDATE system_branding
       SET primary_hex = :primary_hex,
           accent_hex = :accent_hex,
           system_name_en = :system_name_en,
           system_name_am = :system_name_am,
           hero_tagline_en = :hero_tagline_en,
           hero_tagline_am = :hero_tagline_am,
           hero_badge_en = :hero_badge_en,
           hero_badge_am = :hero_badge_am,
           hero_description_en = :hero_description_en,
           hero_description_am = :hero_description_am,
           updated_at = :updated_at
       WHERE branding_id = :branding_id`,
      {
        replacements: {
          branding_id: BRANDING_ROW_ID,
          primary_hex: "#d4af37",
          accent_hex: "#000000",
          updated_at: now,
          ...DEFAULT_BRANDING_COPY,
        },
      }
    );
  },

  async down(queryInterface, Sequelize) {
    // Cannot accurately restore previous arbitrary colors/text
  },
};
