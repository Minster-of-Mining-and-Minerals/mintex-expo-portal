"use strict";

/**
 * System bootstrap: default admin account, core roles, and Super Admin permission grants.
 * Idempotent — safe to re-run on fresh or partial installs.
 */

const { v4: uuidv4 } = require("uuid");
const bcrypt = require("bcrypt");
const { QueryTypes } = require("sequelize");

const ADMIN_USER_ID = "00000000-0000-4000-8000-000000000001";
const SUPER_ADMIN_ROLE_ID = "00000000-0000-4000-8000-000000000002";
const USER_ROLE_ID = "00000000-0000-4000-8000-000000000003";

async function rowExists(sequelize, sql, replacements) {
  const [row] = await sequelize.query(sql, {
    replacements,
    type: QueryTypes.SELECT,
  });
  return Boolean(row);
}

module.exports = {
  async up(queryInterface, Sequelize) {
    const sequelize = queryInterface.sequelize;
    const now = new Date();
    const passwordHash = await bcrypt.hash("password", 10);

    const adminExists = await rowExists(
      sequelize,
      `SELECT user_id FROM users WHERE user_id = :id LIMIT 1`,
      { id: ADMIN_USER_ID }
    );

    if (!adminExists) {
      await queryInterface.bulkInsert("users", [
        {
          user_id: ADMIN_USER_ID,
          full_name: "System Administrator",
          gender: "MALE",
          email: "admin@gmail.com",
          password: passwordHash,
          phone_number: "251911000001",
          is_first_logged_in: false,
          last_login_at: null,
          password_changed_at: null,
          is_active: true,
          structure_id: null,
          created_at: now,
          updated_at: now,
        },
      ]);
    } else {
      console.log("[system-users] Admin user already exists; skip insert.");
    }

    const rolesToInsert = [
      {
        role_id: SUPER_ADMIN_ROLE_ID,
        structure_id: null,
        access_scope: "private",
        name: "Super Admin",
        description: "Full access to all system resources and actions.",
        is_active: true,
        created_at: now,
        updated_at: now,
        deleted_at: null,
      },
      {
        role_id: USER_ROLE_ID,
        structure_id: null,
        access_scope: "public",
        name: "User",
        description: "Standard user role with limited access.",
        is_active: true,
        created_at: now,
        updated_at: now,
        deleted_at: null,
      },
    ];

    for (const role of rolesToInsert) {
      const exists = await rowExists(
        sequelize,
        `SELECT role_id FROM roles WHERE role_id = :id LIMIT 1`,
        { id: role.role_id }
      );
      if (!exists) {
        await queryInterface.bulkInsert("roles", [role]);
      }
    }

    const permissions = await sequelize.query(
      `SELECT permission_id FROM permissions`,
      { type: QueryTypes.SELECT }
    );

    if (permissions?.length) {
      const existingLinks = await sequelize.query(
        `SELECT permission_id FROM role_permissions WHERE role_id = :roleId`,
        {
          replacements: { roleId: SUPER_ADMIN_ROLE_ID },
          type: QueryTypes.SELECT,
        }
      );
      const linked = new Set(existingLinks.map((r) => r.permission_id));
      const rolePermissions = permissions
        .filter((p) => !linked.has(p.permission_id))
        .map((p) => ({
          role_permission_id: uuidv4(),
          role_id: SUPER_ADMIN_ROLE_ID,
          permission_id: p.permission_id,
          is_active: true,
          created_at: now,
          updated_at: now,
        }));

      if (rolePermissions.length) {
        await queryInterface.bulkInsert("role_permissions", rolePermissions);
      }
    }

    const userRoleExists = await rowExists(
      sequelize,
      `SELECT user_role_id FROM user_roles
       WHERE user_id = :userId AND role_id = :roleId LIMIT 1`,
      { userId: ADMIN_USER_ID, roleId: SUPER_ADMIN_ROLE_ID }
    );

    if (!userRoleExists) {
      await queryInterface.bulkInsert("user_roles", [
        {
          user_role_id: uuidv4(),
          user_id: ADMIN_USER_ID,
          role_id: SUPER_ADMIN_ROLE_ID,
          assigned_at: now,
          is_active: true,
          created_at: now,
          updated_at: now,
        },
      ]);
    }
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete(
      "user_roles",
      { user_id: ADMIN_USER_ID },
      {}
    );
    await queryInterface.bulkDelete(
      "role_permissions",
      { role_id: SUPER_ADMIN_ROLE_ID },
      {}
    );
    await queryInterface.bulkDelete(
      "roles",
      { role_id: [SUPER_ADMIN_ROLE_ID, USER_ROLE_ID] },
      {}
    );
    await queryInterface.bulkDelete("users", { user_id: ADMIN_USER_ID }, {});
  },
};
