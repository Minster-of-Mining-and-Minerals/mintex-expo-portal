"use strict";

module.exports = {
  up: async (queryInterface, Sequelize) => {
    // 1. Remove structure_id from dependent tables
    await queryInterface.removeColumn("users", "structure_id").catch(() => {});
    await queryInterface.removeColumn("roles", "structure_id").catch(() => {});
    await queryInterface.removeColumn("events", "structure_id").catch(() => {});
    await queryInterface.removeColumn("event_closure_media", "structure_id").catch(() => {});
    await queryInterface.removeColumn("users", "department_id").catch(() => {});

    // 2. Drop junction tables
    await queryInterface.dropTable("structure_permission_groups").catch(() => {});
    
    // 3. Drop structures and departments tables
    await queryInterface.dropTable("departments").catch(() => {});
    await queryInterface.dropTable("structures").catch(() => {});
  },

  down: async (queryInterface, Sequelize) => {
    // Not safely reversible due to data loss
  },
};
