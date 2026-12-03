"use strict";

const { tableExists, columnExists } = require("../utils/migrationHelpers");

/**
 * Additive: registrations.requested_slot_id — the booth an exhibitor selected when registering.
 * The booth is held (RESERVED) until the registration is approved (allocated) or rejected/cancelled (released).
 * Nullable, so existing registrations are unchanged. Idempotent.
 */
module.exports = {
  async up(queryInterface, Sequelize) {
    if (!(await tableExists(queryInterface, "registrations"))) return;
    if (await columnExists(queryInterface, "registrations", "requested_slot_id")) return;
    await queryInterface.addColumn("registrations", "requested_slot_id", {
      type: Sequelize.UUID,
      allowNull: true,
      references: { model: "exhibition_slots", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "SET NULL",
    });
    await queryInterface.addIndex("registrations", ["requested_slot_id"], {
      name: "registrations_requested_slot_id_idx",
    });
  },

  async down(queryInterface) {
    if (await columnExists(queryInterface, "registrations", "requested_slot_id")) {
      await queryInterface.removeIndex("registrations", "registrations_requested_slot_id_idx").catch(() => {});
      await queryInterface.removeColumn("registrations", "requested_slot_id");
    }
  },
};
