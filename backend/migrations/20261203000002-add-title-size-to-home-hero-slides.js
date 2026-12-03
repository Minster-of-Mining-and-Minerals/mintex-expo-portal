"use strict";

const { tableExists, columnExists } = require("../utils/migrationHelpers");

/**
 * Additive: home_hero_slides.title_size (SM | MD | LG | XL, default LG = the current size).
 * Existing slides get LG, so the home page looks the same. Idempotent.
 */
module.exports = {
  async up(queryInterface, Sequelize) {
    if (!(await tableExists(queryInterface, "home_hero_slides"))) return;
    if (await columnExists(queryInterface, "home_hero_slides", "title_size")) return;
    await queryInterface.addColumn("home_hero_slides", "title_size", {
      type: Sequelize.STRING(4),
      allowNull: false,
      defaultValue: "LG",
    });
  },

  async down(queryInterface) {
    if (await columnExists(queryInterface, "home_hero_slides", "title_size")) {
      await queryInterface.removeColumn("home_hero_slides", "title_size");
    }
  },
};
