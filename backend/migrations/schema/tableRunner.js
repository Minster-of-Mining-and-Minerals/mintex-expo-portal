"use strict";

const { dropEnumTypes } = require("../../utils/migrationHelpers");

/**
 * @typedef {object} TableDefinition
 * @property {string} tableName
 * @property {(Sequelize: import("sequelize").Sequelize) => object} columns
 * @property {(queryInterface: import("sequelize").QueryInterface) => Promise<void>} [indexes]
 * @property {(queryInterface: import("sequelize").QueryInterface) => Promise<void>} [constraints]
 * @property {string[]} [enumTypes] - PostgreSQL enum type names to drop on down()
 */

/**
 * Create one table from a complete schema definition.
 * @param {import("sequelize").QueryInterface} queryInterface
 * @param {import("sequelize").Sequelize} Sequelize
 * @param {TableDefinition} tableDef
 */
async function createTable(queryInterface, Sequelize, tableDef) {
  await queryInterface.createTable(tableDef.tableName, tableDef.columns(Sequelize));
  if (tableDef.indexes) await tableDef.indexes(queryInterface);
  if (tableDef.constraints) await tableDef.constraints(queryInterface);
}

/**
 * Drop one table (and optional enum types).
 * @param {import("sequelize").QueryInterface} queryInterface
 * @param {TableDefinition} tableDef
 */
async function dropTable(queryInterface, tableDef) {
  await queryInterface.dropTable(tableDef.tableName);
  if (tableDef.enumTypes?.length) {
    await dropEnumTypes(queryInterface, tableDef.enumTypes);
  }
}

/**
 * Run multiple table definitions in order (up).
 */
async function createTablesInOrder(queryInterface, Sequelize, tableDefs) {
  for (const def of tableDefs) {
    await createTable(queryInterface, Sequelize, def);
  }
}

/**
 * Drop multiple tables in reverse order (down).
 */
async function dropTablesInReverseOrder(queryInterface, tableDefs) {
  for (let i = tableDefs.length - 1; i >= 0; i--) {
    await dropTable(queryInterface, tableDefs[i]);
  }
}

module.exports = {
  createTable,
  dropTable,
  createTablesInOrder,
  dropTablesInReverseOrder,
};
