"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    const columns = [
      ["system_name_en", { type: Sequelize.TEXT, allowNull: true }],
      ["system_name_am", { type: Sequelize.TEXT, allowNull: true }],
      ["hero_tagline_en", { type: Sequelize.TEXT, allowNull: true }],
      ["hero_tagline_am", { type: Sequelize.TEXT, allowNull: true }],
      ["hero_badge_en", { type: Sequelize.TEXT, allowNull: true }],
      ["hero_badge_am", { type: Sequelize.TEXT, allowNull: true }],
      ["hero_description_en", { type: Sequelize.TEXT, allowNull: true }],
      ["hero_description_am", { type: Sequelize.TEXT, allowNull: true }],
    ];

    for (const [name, definition] of columns) {
      const desc = await queryInterface.describeTable("system_branding");
      if (!desc[name]) {
        await queryInterface.addColumn("system_branding", name, definition);
      }
    }
  },

  async down(queryInterface) {
    const names = [
      "system_name_en",
      "system_name_am",
      "hero_tagline_en",
      "hero_tagline_am",
      "hero_badge_en",
      "hero_badge_am",
      "hero_description_en",
      "hero_description_am",
    ];
    for (const name of names) {
      await queryInterface.removeColumn("system_branding", name).catch(() => {});
    }
  },
};
