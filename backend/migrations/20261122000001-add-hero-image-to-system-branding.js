"use strict";

/**
 * Additive: home page hero background image for the public site.
 *
 * Adds system_branding.hero_image_attachment_id (nullable, FK -> attachments,
 * ON DELETE SET NULL). No existing data is changed or removed; when the column
 * is empty the home page keeps its current plain hero.
 * Idempotent: skips if the table is missing or the column already exists
 * (fresh databases get it from the baseline section).
 */
module.exports = {
  async up(queryInterface, Sequelize) {
    const tables = (await queryInterface.showAllTables()).map((t) =>
      (typeof t === "string" ? t : t.tableName || "").toLowerCase()
    );
    if (!tables.includes("system_branding")) return;

    const columns = await queryInterface.describeTable("system_branding");
    if (columns.hero_image_attachment_id) return;

    await queryInterface.addColumn("system_branding", "hero_image_attachment_id", {
      type: Sequelize.UUID,
      allowNull: true,
      references: { model: "attachments", key: "attachment_id" },
      onUpdate: "CASCADE",
      onDelete: "SET NULL",
    });
  },

  async down(queryInterface) {
    const tables = (await queryInterface.showAllTables()).map((t) =>
      (typeof t === "string" ? t : t.tableName || "").toLowerCase()
    );
    if (!tables.includes("system_branding")) return;

    const columns = await queryInterface.describeTable("system_branding");
    if (!columns.hero_image_attachment_id) return;

    // Removes only the reference to the image; the uploaded file stays in attachments.
    await queryInterface.removeColumn("system_branding", "hero_image_attachment_id");
  },
};
