"use strict";

async function up(queryInterface) {
  await queryInterface.sequelize.query(`
    ALTER TYPE "enum_event_closure_media_media_type"
    ADD VALUE IF NOT EXISTS 'REFERENCE_DOCUMENT';
  `);
}

async function down() {
  // PostgreSQL cannot remove enum values safely; no-op on rollback.
}

module.exports = { up, down };
