"use strict";

/** Adds optional location/address for mobile branch mapping. */
module.exports = {
  async up(queryInterface, Sequelize) {
    const table = await queryInterface.describeTable("structures");
    if (!table.location) {
      await queryInterface.addColumn("structures", "location", {
        type: Sequelize.STRING(500),
        allowNull: true,
      });
    }
  },

  async down(queryInterface) {
    const table = await queryInterface.describeTable("structures");
    if (table.location) {
      await queryInterface.removeColumn("structures", "location");
    }
  },
};
