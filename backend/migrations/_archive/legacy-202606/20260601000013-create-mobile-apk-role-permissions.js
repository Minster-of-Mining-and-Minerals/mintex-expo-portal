"use strict";

const { createTable, dropTable } = require("./schema/tableRunner");
const mobileApkRolePermissions = require("./schema/tables/mobileApkRolePermissions");

/** Upgrade path: junction table merged into 00002 for fresh installs. */
module.exports = {
  async up(queryInterface, Sequelize) {
    const tables = await queryInterface.showAllTables();
    const normalized = tables.map((t) =>
      typeof t === "string" ? t : t.tableName || t
    );
    if (!normalized.includes("mobile_apk_role_permissions")) {
      await createTable(queryInterface, Sequelize, mobileApkRolePermissions);
    }
  },

  async down(queryInterface) {
    const tables = await queryInterface.showAllTables();
    const normalized = tables.map((t) =>
      typeof t === "string" ? t : t.tableName || t
    );
    if (normalized.includes("mobile_apk_role_permissions")) {
      await dropTable(queryInterface, mobileApkRolePermissions);
    }
  },
};
