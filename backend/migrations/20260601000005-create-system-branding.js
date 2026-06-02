"use strict";

const BRANDING_ROW_ID = "a0000000-0000-4000-8000-000000000001";
const { DEFAULT_BRANDING_COPY } = require("../utils/organizationBranding");

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("system_branding", {
      branding_id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
      },
      primary_hex: {
        type: Sequelize.STRING(16),
        allowNull: false,
        defaultValue: "#0f172a",
      },
      accent_hex: {
        type: Sequelize.STRING(16),
        allowNull: false,
        defaultValue: "#1d4ed8",
      },
      logo_attachment_id: {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: "attachments", key: "attachment_id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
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

    await queryInterface.bulkInsert("system_branding", [
      {
        branding_id: BRANDING_ROW_ID,
        primary_hex: "#0f172a",
        accent_hex: "#1d4ed8",
        logo_attachment_id: null,
        ...DEFAULT_BRANDING_COPY,
        updated_at: new Date(),
      },
    ]);
  },

  async down(queryInterface) {
    await queryInterface.dropTable("system_branding");
  },
};
