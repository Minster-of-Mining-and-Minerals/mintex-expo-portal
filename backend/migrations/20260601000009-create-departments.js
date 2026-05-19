"use strict";

const { TIMESTAMPS } = require("../utils/migrationHelpers");

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("departments", {
      department_id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      structure_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: "structures", key: "structure_id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      parent_id: {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: "departments", key: "department_id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
      name: { type: Sequelize.STRING(255), allowNull: false },
      level: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 1 },
      is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      ...TIMESTAMPS(Sequelize),
      deleted_at: { type: Sequelize.DATE, allowNull: true },
    });

    await queryInterface.addIndex(
      "departments",
      ["structure_id", "parent_id", "name"],
      { unique: true, name: "departments_structure_parent_name_unique" }
    );
    await queryInterface.addIndex("departments", ["structure_id"]);
    await queryInterface.addIndex("departments", ["parent_id"]);

    await queryInterface.addColumn("users", "department_id", {
      type: Sequelize.UUID,
      allowNull: true,
      references: { model: "departments", key: "department_id" },
      onUpdate: "CASCADE",
      onDelete: "SET NULL",
    });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn("users", "department_id");
    await queryInterface.dropTable("departments");
  },
};
