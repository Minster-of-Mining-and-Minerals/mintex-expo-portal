"use strict";

const { TIMESTAMPS } = require("../../../utils/migrationHelpers");

/** Junction: static mobile APK role ↔ permissions. */
module.exports = {
  tableName: "mobile_apk_role_permissions",
  columns: (Sequelize) => ({
    apk_role: {
      type: Sequelize.STRING(32),
      allowNull: false,
      primaryKey: true,
      references: { model: "mobile_apk_roles", key: "code" },
      onUpdate: "CASCADE",
      onDelete: "CASCADE",
    },
    permission_id: {
      type: Sequelize.UUID,
      allowNull: false,
      primaryKey: true,
      references: { model: "permissions", key: "permission_id" },
      onUpdate: "CASCADE",
      onDelete: "CASCADE",
    },
    created_at: {
      type: Sequelize.DATE,
      allowNull: false,
      defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
    },
  }),
};
