"use strict";

const { TIMESTAMPS } = require("../../../utils/migrationHelpers");

/** Complete definition for `issue_categories`. */
module.exports = {
  tableName: "issue_categories",
  columns: (Sequelize) => ({
    issue_category_id: {
      type: Sequelize.UUID,
      defaultValue: Sequelize.UUIDV4,
      primaryKey: true,
      allowNull: false,
    },
    name: { type: Sequelize.STRING(120), allowNull: false },
    code: { type: Sequelize.STRING(60), allowNull: false, unique: true },
    description: { type: Sequelize.TEXT, allowNull: true },
    is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
    sort_order: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
    created_by: {
      type: Sequelize.UUID,
      allowNull: true,
      references: { model: "users", key: "user_id" },
      onUpdate: "CASCADE",
      onDelete: "SET NULL",
    },
    ...TIMESTAMPS(Sequelize),
  }),
  indexes: async (queryInterface) => {
    await queryInterface.addIndex("issue_categories", ["is_active"]);
    await queryInterface.addIndex("issue_categories", ["sort_order"]);
    await queryInterface.addIndex("issue_categories", ["name"]);
  },
};
