"use strict";

const {
  TIMESTAMPS,
  safeCreateTable,
  safeAddIndex,
} = require("../../../../utils/migrationHelpers");

async function up(queryInterface, Sequelize) {
  await safeCreateTable(queryInterface, "attachments", {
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

  await safeCreateTable(queryInterface, "structures", {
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
    location: { type: Sequelize.STRING(500), allowNull: true },
    is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
    ...TIMESTAMPS(Sequelize),
    deleted_at: { type: Sequelize.DATE, allowNull: true },
  });

  await safeAddIndex(queryInterface, "structures", ["parent_id", "name"], {
    name: "idx_structures_parent_id_name",
  });

  await safeCreateTable(queryInterface, "permissions", {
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

  await safeAddIndex(queryInterface, "permissions", ["resource", "action"], {
    unique: true,
    name: "uq_permissions_resource_action",
  });

  await safeCreateTable(queryInterface, "roles", {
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

  await safeCreateTable(queryInterface, "permission_groups", {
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
}

module.exports = { up };
