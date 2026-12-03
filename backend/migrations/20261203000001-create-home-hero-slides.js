"use strict";

const { safeCreateTable, safeAddIndex, tableExists } = require("../utils/migrationHelpers");
const { homeHeroSlidesColumns } = require("./schema/tables/homeHeroSlides");

/**
 * Additive: home page hero slideshow.
 * - New table home_hero_slides (image/video slides with EN/AM texts and buttons).
 * - New column system_branding.hero_slide_interval_seconds (default 6).
 * No existing data is changed or removed. Idempotent.
 */
module.exports = {
  async up(queryInterface, Sequelize) {
    await safeCreateTable(queryInterface, "home_hero_slides", homeHeroSlidesColumns(Sequelize));
    await safeAddIndex(queryInterface, "home_hero_slides", ["is_active", "sort_order"], {
      name: "home_hero_slides_active_order_idx",
    });

    if (await tableExists(queryInterface, "system_branding")) {
      const columns = await queryInterface.describeTable("system_branding");
      if (!columns.hero_slide_interval_seconds) {
        await queryInterface.addColumn("system_branding", "hero_slide_interval_seconds", {
          type: Sequelize.INTEGER,
          allowNull: false,
          defaultValue: 6,
        });
      }
    }
  },

  async down(queryInterface) {
    if (await tableExists(queryInterface, "system_branding")) {
      const columns = await queryInterface.describeTable("system_branding");
      if (columns.hero_slide_interval_seconds) {
        await queryInterface.removeColumn("system_branding", "hero_slide_interval_seconds");
      }
    }
    // Uploaded media stays in attachments; only the slide records are dropped.
    if (await tableExists(queryInterface, "home_hero_slides")) {
      await queryInterface.dropTable("home_hero_slides");
    }
  },
};
