"use strict";

/**
 * Shared helpers for Sequelize migrations (PostgreSQL).
 *
 * Table definitions live in migrations/schema/tables/ (one file per table).
 * Domain migrations use migrations/schema/tableRunner.js and schema/baseline/.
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

function normalizeTableNames(tables) {
  return tables.map((t) =>
    typeof t === "string" ? t : t.tableName || t.name || String(t)
  );
}

async function tableExists(queryInterface, tableName) {
  const tables = normalizeTableNames(await queryInterface.showAllTables());
  return tables.includes(tableName);
}

async function columnExists(queryInterface, tableName, columnName) {
  if (!(await tableExists(queryInterface, tableName))) return false;
  try {
    const description = await queryInterface.describeTable(tableName);
    return Object.prototype.hasOwnProperty.call(description, columnName);
  } catch {
    return false;
  }
}

async function indexExists(queryInterface, tableName, indexName) {
  if (!(await tableExists(queryInterface, tableName))) return false;
  try {
    const indexes = await queryInterface.showIndex(tableName);
    return indexes.some((idx) => idx.name === indexName);
  } catch {
    return false;
  }
}

async function constraintExists(queryInterface, tableName, constraintName) {
  const [rows] = await queryInterface.sequelize.query(
    `
    SELECT 1
    FROM information_schema.table_constraints
    WHERE table_schema = 'public'
      AND table_name = :tableName
      AND constraint_name = :constraintName
    LIMIT 1
    `,
    { replacements: { tableName, constraintName } }
  );
  return rows.length > 0;
}

async function enumTypeExists(queryInterface, enumName) {
  const [rows] = await queryInterface.sequelize.query(
    `
    SELECT 1
    FROM pg_type
    WHERE typname = :enumName
    LIMIT 1
    `,
    { replacements: { enumName } }
  );
  return rows.length > 0;
}

async function safeCreateTable(queryInterface, tableName, columns, options) {
  if (await tableExists(queryInterface, tableName)) return false;
  await queryInterface.createTable(tableName, columns, options);
  return true;
}

async function safeDropTable(queryInterface, tableName, options) {
  if (!(await tableExists(queryInterface, tableName))) return false;
  await queryInterface.dropTable(tableName, options);
  return true;
}

async function safeAddColumn(queryInterface, tableName, columnName, definition) {
  if (await columnExists(queryInterface, tableName, columnName)) return false;
  await queryInterface.addColumn(tableName, columnName, definition);
  return true;
}

async function safeRemoveColumn(queryInterface, tableName, columnName) {
  if (!(await columnExists(queryInterface, tableName, columnName))) return false;
  await queryInterface.removeColumn(tableName, columnName);
  return true;
}

async function safeAddIndex(queryInterface, tableName, columns, options = {}) {
  if (options.name && (await indexExists(queryInterface, tableName, options.name))) {
    return false;
  }
  await queryInterface.addIndex(tableName, columns, options);
  return true;
}

async function safeRemoveIndex(queryInterface, tableName, indexName) {
  if (!(await indexExists(queryInterface, tableName, indexName))) return false;
  await queryInterface.removeIndex(tableName, indexName);
  return true;
}

async function safeAddConstraint(queryInterface, tableName, options) {
  if (options.name && (await constraintExists(queryInterface, tableName, options.name))) {
    return false;
  }
  await queryInterface.addConstraint(tableName, options);
  return true;
}

async function safeRemoveConstraint(queryInterface, tableName, constraintName) {
  if (!(await constraintExists(queryInterface, tableName, constraintName))) return false;
  await queryInterface.removeConstraint(tableName, constraintName);
  return true;
}

async function dropEnumTypes(queryInterface, enumNames) {
  for (const name of enumNames) {
    if (!(await enumTypeExists(queryInterface, name))) continue;
    await queryInterface.sequelize.query(`DROP TYPE IF EXISTS "${name}" CASCADE;`);
  }
}

async function safeBulkInsert(queryInterface, tableName, rows, options = {}) {
  if (!rows?.length || !(await tableExists(queryInterface, tableName))) return false;
  await queryInterface.bulkInsert(tableName, rows, options);
  return true;
}

module.exports = {
  TIMESTAMPS,
  normalizeTableNames,
  tableExists,
  columnExists,
  indexExists,
  constraintExists,
  enumTypeExists,
  safeCreateTable,
  safeDropTable,
  safeAddColumn,
  safeRemoveColumn,
  safeAddIndex,
  safeRemoveIndex,
  safeAddConstraint,
  safeRemoveConstraint,
  dropEnumTypes,
  safeBulkInsert,
};
