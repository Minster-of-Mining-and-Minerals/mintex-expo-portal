"use strict";

const { TIMESTAMPS } = require("../utils/migrationHelpers");
const { createTable, dropTable } = require("./schema/tableRunner");
const mobileApkRoles = require("./schema/tables/mobileApkRoles");
const mobileApkRolePermissions = require("./schema/tables/mobileApkRolePermissions");

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await createTable(queryInterface, Sequelize, mobileApkRoles);

    await queryInterface.createTable("users", {
      user_id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      full_name: { type: Sequelize.STRING(100), allowNull: false },
      email: { type: Sequelize.STRING(255), allowNull: false, unique: true },
      password: { type: Sequelize.STRING(255), allowNull: false },
      phone_number: { type: Sequelize.STRING(50), allowNull: true, unique: true },
      profile_image_attachment_id: {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: "attachments", key: "attachment_id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
      is_first_logged_in: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
      last_login_at: { type: Sequelize.DATE, allowNull: true },
      password_changed_at: { type: Sequelize.DATE, allowNull: true },
      is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      structure_id: {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: "structures", key: "structure_id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
      apk_role: {
        type: Sequelize.STRING(32),
        allowNull: true,
        references: { model: "mobile_apk_roles", key: "code" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
      otp: { type: Sequelize.STRING, allowNull: true },
      otp_expiry: { type: Sequelize.DATE, allowNull: true },
      ...TIMESTAMPS(Sequelize),
      deleted_at: { type: Sequelize.DATE, allowNull: true },
    });

    await queryInterface.addIndex("users", ["apk_role"], {
      name: "users_apk_role_idx",
    });

    await queryInterface.addConstraint("attachments", {
      fields: ["uploaded_by"],
      type: "foreign key",
      name: "attachments_uploaded_by_fkey",
      references: { table: "users", field: "user_id" },
      onUpdate: "CASCADE",
      onDelete: "SET NULL",
    });

    await queryInterface.createTable("role_permissions", {
      role_permission_id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      role_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: "roles", key: "role_id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      permission_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: "permissions", key: "permission_id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      ...TIMESTAMPS(Sequelize),
    });

    await queryInterface.addIndex("role_permissions", ["role_id", "permission_id"], {
      unique: true,
      name: "role_permissions_role_id_permission_id_unique",
    });

    await queryInterface.createTable("user_roles", {
      user_role_id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      user_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: "users", key: "user_id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      role_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: "roles", key: "role_id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      assigned_by: {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: "users", key: "user_id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
      assigned_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
      },
      is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      ...TIMESTAMPS(Sequelize),
    });

    await queryInterface.addIndex("user_roles", ["user_id", "role_id"], {
      unique: true,
      name: "user_roles_user_id_role_id_unique",
    });

    await queryInterface.createTable("permission_group_permissions", {
      permission_group_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: "permission_groups", key: "permission_group_id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      permission_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: "permissions", key: "permission_id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
      },
    });

    await queryInterface.addConstraint("permission_group_permissions", {
      fields: ["permission_group_id", "permission_id"],
      type: "primary key",
      name: "pk_permission_group_permissions",
    });

    await queryInterface.createTable("user_permission_groups", {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      user_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: "users", key: "user_id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      permission_group_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: "permission_groups", key: "permission_group_id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
    });

    await queryInterface.addIndex(
      "user_permission_groups",
      ["user_id", "permission_group_id"],
      { unique: true, name: "user_permission_groups_user_group_unique" }
    );

    await queryInterface.createTable("structure_permission_groups", {
      id: {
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
      permission_group_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: "permission_groups", key: "permission_group_id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
    });

    await queryInterface.addIndex(
      "structure_permission_groups",
      ["structure_id", "permission_group_id"],
      { unique: true, name: "structure_permission_groups_unique" }
    );

    await createTable(queryInterface, Sequelize, mobileApkRolePermissions);
  },

  async down(queryInterface) {
    await dropTable(queryInterface, mobileApkRolePermissions);
    await queryInterface.dropTable("structure_permission_groups");
    await queryInterface.dropTable("user_permission_groups");
    await queryInterface.dropTable("permission_group_permissions");
    await queryInterface.dropTable("user_roles");
    await queryInterface.dropTable("role_permissions");
    await queryInterface.removeConstraint(
      "attachments",
      "attachments_uploaded_by_fkey"
    );
    await queryInterface.removeIndex("users", "users_apk_role_idx").catch(() => {});
    await queryInterface.dropTable("users");
    await dropTable(queryInterface, mobileApkRoles);
  },
};
