"use strict";

/**
 * Re-sync admin user + Super Admin role with ALL permissions.
 * Does NOT delete users, roles, or existing data — only inserts missing rows
 * and reactivates Super Admin permission links.
 *
 * Usage:
 *   npm run seed:admin
 */

require("dotenv").config();

const { QueryTypes } = require("sequelize");
const { sequelize } = require("../models");

const ADMIN_USER_ID = "00000000-0000-4000-8000-000000000001";
const SUPER_ADMIN_ROLE_ID = "00000000-0000-4000-8000-000000000002";

const permissionsSeeder = require("../seeders/20260602000001-seed-permissions");
const systemUsersSeeder = require("../seeders/20260602000002-seed-system-users");

async function reactivateSuperAdminGrants() {
  const [permResult] = await sequelize.query(
    `UPDATE role_permissions
     SET is_active = true, updated_at = NOW()
     WHERE role_id = :roleId`,
    { replacements: { roleId: SUPER_ADMIN_ROLE_ID } }
  );

  const [userRoleResult] = await sequelize.query(
    `UPDATE user_roles
     SET is_active = true, updated_at = NOW()
     WHERE user_id = :userId AND role_id = :roleId`,
    {
      replacements: { userId: ADMIN_USER_ID, roleId: SUPER_ADMIN_ROLE_ID },
    }
  );

  return {
    rolePermissionsReactivated: permResult?.rowCount ?? 0,
    userRoleReactivated: userRoleResult?.rowCount ?? 0,
  };
}

async function printSummary() {
  const [admin] = await sequelize.query(
    `SELECT user_id, email, full_name, is_active FROM users WHERE user_id = :id LIMIT 1`,
    { replacements: { id: ADMIN_USER_ID }, type: QueryTypes.SELECT }
  );

  const [counts] = await sequelize.query(
    `SELECT
       (SELECT COUNT(*)::int FROM permissions WHERE is_active = true) AS total_permissions,
       (SELECT COUNT(*)::int FROM role_permissions WHERE role_id = :roleId AND is_active = true) AS super_admin_permissions,
       (SELECT COUNT(*)::int FROM user_roles WHERE user_id = :userId AND role_id = :roleId AND is_active = true) AS admin_has_role
     `,
    {
      replacements: { roleId: SUPER_ADMIN_ROLE_ID, userId: ADMIN_USER_ID },
      type: QueryTypes.SELECT,
    }
  );

  console.log("\n--- Admin re-seed summary ---");
  if (admin) {
    console.log(`Admin: ${admin.email} (${admin.full_name}) active=${admin.is_active}`);
  } else {
    console.log("Admin user was not found after seed — check logs.");
  }
  console.log(
    `Permissions: ${counts.super_admin_permissions}/${counts.total_permissions} granted to Super Admin`
  );
  console.log(`Admin linked to Super Admin role: ${counts.admin_has_role > 0 ? "yes" : "no"}`);
  console.log("Default password (new installs only): password");
  console.log("Login: admin@gmail.com\n");
}

async function main() {
  const queryInterface = sequelize.getQueryInterface();

  try {
    await sequelize.authenticate();
    console.log("Database connected.");

    console.log("Step 1/3: Sync permission catalog (insert missing only)...");
    await permissionsSeeder.up(queryInterface, sequelize.Sequelize);

    console.log("Step 2/3: Sync admin user, Super Admin role, and grants...");
    await systemUsersSeeder.up(queryInterface, sequelize.Sequelize);

    console.log("Step 3/3: Reactivate Super Admin grants...");
    const reactivated = await reactivateSuperAdminGrants();
    console.log(
      `Reactivated ${reactivated.rolePermissionsReactivated} role_permissions, ${reactivated.userRoleReactivated} user_roles row(s).`
    );

    await printSummary();
    process.exit(0);
  } catch (error) {
    console.error("Admin re-seed failed:", error.message);
    console.error(error);
    process.exit(1);
  } finally {
    await sequelize.close();
  }
}

main();
