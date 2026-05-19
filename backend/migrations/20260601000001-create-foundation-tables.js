"use strict";

const { TIMESTAMPS } = require("../utils/migrationHelpers");

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("attachments", {
      attachment_id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      file_name: { type: Sequelize.STRING(255), allowNull: false },
      file_path: { type: Sequelize.STRING(500), allowNull: false },
      uploaded_by: { type: Sequelize.UUID, allowNull: true },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
      },
    });

    await queryInterface.createTable("structures", {
      structure_id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      parent_id: {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: "structures", key: "structure_id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
      name: { type: Sequelize.STRING(255), allowNull: false },
      level: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 1 },
      is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      ...TIMESTAMPS(Sequelize),
      deleted_at: { type: Sequelize.DATE, allowNull: true },
    });

    await queryInterface.addIndex("structures", ["parent_id", "name"]);

    await queryInterface.createTable("permissions", {
      permission_id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      resource: { type: Sequelize.STRING(100), allowNull: false },
      action: { type: Sequelize.STRING(100), allowNull: false },
      is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      ...TIMESTAMPS(Sequelize),
    });

    await queryInterface.addIndex("permissions", ["resource", "action"], {
      unique: true,
      name: "permissions_resource_action_unique",
    });

    await queryInterface.createTable("roles", {
      role_id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      structure_id: {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: "structures", key: "structure_id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
      access_scope: {
        type: Sequelize.STRING(20),
        allowNull: false,
        defaultValue: "structure",
      },
      name: { type: Sequelize.STRING(100), allowNull: false, unique: true },
      description: { type: Sequelize.TEXT, allowNull: true },
      is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      ...TIMESTAMPS(Sequelize),
      deleted_at: { type: Sequelize.DATE, allowNull: true },
    });

    await queryInterface.createTable("permission_groups", {
      permission_group_id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      name: { type: Sequelize.STRING(150), allowNull: false },
      description: { type: Sequelize.TEXT, allowNull: true },
      is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      ...TIMESTAMPS(Sequelize),
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable("permission_groups");
    await queryInterface.dropTable("roles");
    await queryInterface.dropTable("permissions");
    await queryInterface.dropTable("structures");
    await queryInterface.dropTable("attachments");
  },
};
