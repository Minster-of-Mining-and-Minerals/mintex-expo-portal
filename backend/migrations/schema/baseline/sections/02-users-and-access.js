"use strict";

const {
  TIMESTAMPS,
  safeCreateTable,
  safeAddIndex,
  safeAddConstraint,
} = require("../../../../utils/migrationHelpers");
const { createTable } = require("../../tableRunner");
const mobileApkRoles = require("../../tables/mobileApkRoles");
const mobileApkRolePermissions = require("../../tables/mobileApkRolePermissions");

async function up(queryInterface, Sequelize) {
  await createTable(queryInterface, Sequelize, mobileApkRoles);

  await safeCreateTable(queryInterface, "users", {
    user_id: {
      type: Sequelize.UUID,
      defaultValue: Sequelize.UUIDV4,
      primaryKey: true,
      allowNull: false,
    },
    full_name: { type: Sequelize.STRING(100), allowNull: false },
    gender: {
      type: Sequelize.ENUM("MALE", "FEMALE"),
      allowNull: false,
    },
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
    account_credentials_sent_at: {
      type: Sequelize.DATE,
      allowNull: true,
      comment:
        "When welcome credentials were emailed/SMSed after first permission grant",
    },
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

  await safeAddIndex(queryInterface, "users", ["apk_role"], {
    name: "idx_users_apk_role",
  });

  await safeAddConstraint(queryInterface, "attachments", {
    fields: ["uploaded_by"],
    type: "foreign key",
    name: "fk_attachments_users",
    references: { table: "users", field: "user_id" },
    onUpdate: "CASCADE",
    onDelete: "SET NULL",
  });

  await safeCreateTable(queryInterface, "role_permissions", {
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

  await safeAddIndex(queryInterface, "role_permissions", ["role_id", "permission_id"], {
    unique: true,
    name: "uq_role_permissions_role_id_permission_id",
  });

  await safeCreateTable(queryInterface, "user_roles", {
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

  await safeAddIndex(queryInterface, "user_roles", ["user_id", "role_id"], {
    unique: true,
    name: "uq_user_roles_user_id_role_id",
  });

  await safeCreateTable(queryInterface, "permission_group_permissions", {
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

  await safeAddConstraint(queryInterface, "permission_group_permissions", {
    fields: ["permission_group_id", "permission_id"],
    type: "primary key",
    name: "pk_permission_group_permissions",
  });

  await safeCreateTable(queryInterface, "user_permission_groups", {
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

  await safeAddIndex(
    queryInterface,
    "user_permission_groups",
    ["user_id", "permission_group_id"],
    { unique: true, name: "uq_user_permission_groups_user_id_group_id" }
  );

  await safeCreateTable(queryInterface, "structure_permission_groups", {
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

  await safeAddIndex(
    queryInterface,
    "structure_permission_groups",
    ["structure_id", "permission_group_id"],
    { unique: true, name: "uq_structure_permission_groups_structure_group" }
  );

  await createTable(queryInterface, Sequelize, mobileApkRolePermissions);
}

module.exports = { up };
