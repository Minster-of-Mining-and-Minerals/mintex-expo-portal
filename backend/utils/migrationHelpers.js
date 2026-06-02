"use strict";

/**
 * Shared helpers for Sequelize migrations (PostgreSQL).
 *
 * Table definitions live in migrations/schema/tables/ (one file per table).
 * Domain migrations should use migrations/schema/tableRunner.js.
 */

const TIMESTAMPS = (Sequelize) => ({
  created_at: {
    type: Sequelize.DATE,
    allowNull: false,
    defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
  },
  updated_at: {
    type: Sequelize.DATE,
    allowNull: false,
    defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
  },
});

async function dropEnumTypes(queryInterface, enumNames) {
  for (const name of enumNames) {
    await queryInterface.sequelize.query(
      `DROP TYPE IF EXISTS "${name}" CASCADE;`
    );
  }
}

module.exports = {
  TIMESTAMPS,
  dropEnumTypes,
};
