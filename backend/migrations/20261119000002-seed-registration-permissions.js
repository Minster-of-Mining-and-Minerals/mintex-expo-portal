"use strict";

const { v4: uuidv4 } = require("uuid");

const REGISTRATION_PERMISSIONS = [
  { resource: "registration_forms", action: "view" },
  { resource: "registration_forms", action: "create" },
  { resource: "registration_forms", action: "update" },
  { resource: "registration_forms", action: "archive" },

  { resource: "registration_cards", action: "view" },
  { resource: "registration_cards", action: "create" },
  { resource: "registration_cards", action: "update" },
  { resource: "registration_cards", action: "publish" },
  { resource: "registration_cards", action: "unpublish" },
  { resource: "registration_cards", action: "archive" },

  { resource: "registrations", action: "view" },
  { resource: "registrations", action: "update_status" },
  { resource: "registrations", action: "export" },
  { resource: "registrations", action: "view_files" },
];

const SUPER_ADMIN_ROLE_ID = "00000000-0000-4000-8000-000000000002";

/**
 * On a fresh database the roles are created by the seeders, which run after all
 * migrations (and give the Super Admin role every permission). So only link a
 * permission to Super Admin here when that role already exists.
 */
async function superAdminRoleExists(queryInterface) {
  const id = await queryInterface.rawSelect(
    "roles",
    { where: { role_id: SUPER_ADMIN_ROLE_ID } },
    ["role_id"]
  );
  return Boolean(id);
}

module.exports = {
  up: async (queryInterface, Sequelize) => {
    const now = new Date();

    for (const perm of REGISTRATION_PERMISSIONS) {
      const existing = await queryInterface.rawSelect(
        "permissions",
        {
          where: {
            resource: perm.resource,
            action: perm.action,
          },
        },
        ["permission_id"]
      );

      let permId = existing;
      if (!permId) {
        permId = uuidv4();
        await queryInterface.bulkInsert("permissions", [
          {
            permission_id: permId,
            resource: perm.resource,
            action: perm.action,
            is_active: true,
            created_at: now,
            updated_at: now,
          },
        ]);
      }

      // Check role_permissions for super admin
      const rolePermExisting = await queryInterface.rawSelect(
        "role_permissions",
        {
          where: {
            role_id: SUPER_ADMIN_ROLE_ID,
            permission_id: permId,
          },
        },
        ["role_permission_id"]
      );

      if (!rolePermExisting && (await superAdminRoleExists(queryInterface))) {
        await queryInterface.bulkInsert("role_permissions", [
          {
            role_permission_id: uuidv4(),
            role_id: SUPER_ADMIN_ROLE_ID,
            permission_id: permId,
            is_active: true,
            created_at: now,
            updated_at: now,
          },
        ]);
      }
    }
  },

  down: async (queryInterface, Sequelize) => {
    for (const perm of REGISTRATION_PERMISSIONS) {
      const permId = await queryInterface.rawSelect(
        "permissions",
        {
          where: {
            resource: perm.resource,
            action: perm.action,
          },
        },
        ["permission_id"]
      );

      if (permId) {
        await queryInterface.bulkDelete("role_permissions", {
          permission_id: permId,
        });
        await queryInterface.bulkDelete("permissions", {
          permission_id: permId,
        });
      }
    }
  },
};

