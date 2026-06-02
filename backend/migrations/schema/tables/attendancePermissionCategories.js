"use strict";

const { TIMESTAMPS } = require("../../../utils/migrationHelpers");

module.exports = {
  tableName: "attendance_permission_categories",
  columns: (Sequelize) => ({
    category_id: {
      type: Sequelize.UUID,
      defaultValue: Sequelize.UUIDV4,
      primaryKey: true,
      allowNull: false,
    },
    name: { type: Sequelize.STRING(100), allowNull: false, unique: true },
    description: { type: Sequelize.TEXT, allowNull: true },
    sort_order: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
    is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
    ...TIMESTAMPS(Sequelize),
  }),
};
