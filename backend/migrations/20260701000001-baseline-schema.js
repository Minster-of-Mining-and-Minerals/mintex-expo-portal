"use strict";

const baseline = require("./schema/baseline");

/**
 * Production baseline — creates the full application schema in one migration run.
 *
 * Idempotent: safeCreateTable / safeAddColumn guards prevent duplicate object errors.
 * Rollback: drops child tables before parents with existence checks (see schema/baseline/down.js).
 *
 * @type {import('sequelize-cli').Migration}
 */
module.exports = {
  async up(queryInterface, Sequelize) {
    await baseline.up(queryInterface, Sequelize);
  },

  async down(queryInterface) {
    await baseline.down(queryInterface);
  },
};
