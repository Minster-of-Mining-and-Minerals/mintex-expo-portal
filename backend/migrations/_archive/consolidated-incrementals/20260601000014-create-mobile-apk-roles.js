"use strict";

const { TIMESTAMPS } = require("../utils/migrationHelpers");

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("mobile_apk_roles", {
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
    });

    await queryInterface.addColumn("users", "apk_role", {
      type: Sequelize.STRING(32),
      allowNull: true,
      references: {
        model: "mobile_apk_roles",
        key: "code",
      },
      onUpdate: "CASCADE",
      onDelete: "SET NULL",
    });

    await queryInterface.addIndex("users", ["apk_role"], {
      name: "users_apk_role_idx",
    });
  },

  async down(queryInterface) {
    await queryInterface.removeIndex("users", "users_apk_role_idx");
    await queryInterface.removeColumn("users", "apk_role");
    await queryInterface.dropTable("mobile_apk_roles");
  },
};
