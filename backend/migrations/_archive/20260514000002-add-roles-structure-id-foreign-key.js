"use strict";

const FK_NAME = "roles_structure_id_fkey";

module.exports = {
  async up(queryInterface, Sequelize) {
    const desc = await queryInterface.describeTable("roles");
    if (!desc.structure_id) {
      await queryInterface.addColumn("roles", "structure_id", {
        type: Sequelize.UUID,
        allowNull: true,
      });
    }

    try {
      await queryInterface.addConstraint("roles", {
        fields: ["structure_id"],
        type: "foreign key",
        name: FK_NAME,
        references: { table: "structures", field: "structure_id" },
        onDelete: "SET NULL",
        onUpdate: "CASCADE",
      });
    } catch (e) {
      const msg = String(e?.message || e);
      if (!/already exists|duplicate/i.test(msg)) throw e;
    }
  },

  async down(queryInterface) {
    await queryInterface.removeConstraint("roles", FK_NAME).catch(() => {});
  },
};
