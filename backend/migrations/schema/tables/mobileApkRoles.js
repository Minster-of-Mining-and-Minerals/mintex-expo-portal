"use strict";

const { TIMESTAMPS } = require("../../../utils/migrationHelpers");

/** Static mobile APK roles (seeded; no CRUD APIs). */
module.exports = {
  tableName: "mobile_apk_roles",
  columns: (Sequelize) => ({
    code: {
      type: Sequelize.STRING(32),
      primaryKey: true,
      allowNull: false,
    },
    display_name: {
      type: Sequelize.STRING(100),
      allowNull: false,
    },
    description: {
      type: Sequelize.TEXT,
      allowNull: true,
    },
    sort_order: {
      type: Sequelize.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    ...TIMESTAMPS(Sequelize),
  }),
};
