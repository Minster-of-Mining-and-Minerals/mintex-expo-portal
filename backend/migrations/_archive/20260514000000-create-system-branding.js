"use strict";

const BRANDING_ROW_ID = "a0000000-0000-4000-8000-000000000001";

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
        references: {
          model: "attachments",
          key: "attachment_id",
        },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn("NOW"),
      },
    });

    await queryInterface.bulkInsert("system_branding", [
      {
        branding_id: BRANDING_ROW_ID,
        primary_hex: "#0f172a",
        accent_hex: "#1d4ed8",
        logo_attachment_id: null,
        updated_at: new Date(),
      },
    ]);
  },

  async down(queryInterface) {
    await queryInterface.dropTable("system_branding");
  },
};
