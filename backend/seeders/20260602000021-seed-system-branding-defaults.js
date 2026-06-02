"use strict";

const BRANDING_ROW_ID = "a0000000-0000-4000-8000-000000000001";
const { DEFAULT_BRANDING_COPY } = require("../utils/organizationBranding");

/**
 * Sets default ALDAB / Golden Monday branding copy on the singleton row.
 * Idempotent: updates text fields on every run.
 */
module.exports = {
  async up(queryInterface) {
    const now = new Date();
    await queryInterface.sequelize.query(
      `UPDATE system_branding
       SET system_name_en = :system_name_en,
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
          updated_at: now,
          ...DEFAULT_BRANDING_COPY,
        },
      }
    );
    console.log("[seed branding] Updated system branding copy for ALDAB.");
  },

  async down() {
    // Non-destructive; branding text remains.
  },
};
