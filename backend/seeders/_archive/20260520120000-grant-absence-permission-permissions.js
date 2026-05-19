"use strict";

const { v4: uuidv4 } = require("uuid");
const { QueryTypes } = require("sequelize");

const SEED_DESC_PREFIX = "SEED:structure-staff|";
const SUPER_ADMIN_ROLE_ID = "00000000-0000-4000-8000-000000000002";

const ABSENCE_PERMISSIONS = [
  ["absence_permission", "read"],
  ["absence_permission", "grant"],
  ["attendance_permission_category", "read"],
];

const SUPER_ADMIN_ONLY = [
  ["attendance_permission_category", "create"],
  ["attendance_permission_category", "update"],
  ["attendance_permission_category", "delete"],
];

module.exports = {
  async up(queryInterface) {
    const sequelize = queryInterface.sequelize;
    const now = new Date();

    const permissionRows = await sequelize.query(
      `SELECT permission_id, resource, action FROM permissions WHERE is_active = true`,
      { type: QueryTypes.SELECT }
    );
    const permKey = (r, a) => `${r}:${a}`.toLowerCase();
    const permissionIdByKey = new Map(
      permissionRows.map((p) => [permKey(p.resource, p.action), p.permission_id])
    );

    const staffPermissionIds = [];
    for (const [resource, action] of ABSENCE_PERMISSIONS) {
      const id = permissionIdByKey.get(permKey(resource, action));
      if (id) staffPermissionIds.push(id);
    }

    const superAdminPermissionIds = [...staffPermissionIds];
    for (const [resource, action] of SUPER_ADMIN_ONLY) {
      const id = permissionIdByKey.get(permKey(resource, action));
      if (id) superAdminPermissionIds.push(id);
    }

    const groups = await sequelize.query(
      `SELECT permission_group_id FROM permission_groups WHERE description LIKE :pattern`,
      {
        replacements: { pattern: `${SEED_DESC_PREFIX}%` },
        type: QueryTypes.SELECT,
      }
    );

    for (const group of groups) {
      const existing = await sequelize.query(
        `SELECT permission_id FROM permission_group_permissions WHERE permission_group_id = :groupId`,
        {
          replacements: { groupId: group.permission_group_id },
          type: QueryTypes.SELECT,
        }
      );
      const existingIds = new Set(existing.map((r) => r.permission_id));
      const toInsert = staffPermissionIds
        .filter((pid) => !existingIds.has(pid))
        .map((permission_id) => ({
          permission_group_id: group.permission_group_id,
          permission_id,
          created_at: now,
        }));
      if (toInsert.length) {
        await queryInterface.bulkInsert("permission_group_permissions", toInsert);
      }
    }

    const existingRole = await sequelize.query(
      `SELECT permission_id FROM role_permissions WHERE role_id = :roleId`,
      {
        replacements: { roleId: SUPER_ADMIN_ROLE_ID },
        type: QueryTypes.SELECT,
      }
    );
    const existingRoleIds = new Set(existingRole.map((r) => r.permission_id));
    const roleToInsert = superAdminPermissionIds
      .filter((pid) => !existingRoleIds.has(pid))
      .map((permission_id) => ({
        role_permission_id: uuidv4(),
        role_id: SUPER_ADMIN_ROLE_ID,
        permission_id,
        is_active: true,
        created_at: now,
        updated_at: now,
      }));
    if (roleToInsert.length) {
      await queryInterface.bulkInsert("role_permissions", roleToInsert);
    }

    console.log(
      `[grant absence-permission] Granted staff permissions to ${groups.length} group(s); full set to Super Admin.`
    );
  },

  async down(queryInterface) {
    const sequelize = queryInterface.sequelize;
    const all = [...ABSENCE_PERMISSIONS, ...SUPER_ADMIN_ONLY];
    const keys = all.map(([r, a]) => `'${r}:${a}'`.toLowerCase());
    const permissionRows = await sequelize.query(
      `SELECT permission_id FROM permissions WHERE LOWER(resource || ':' || action) IN (${keys.map((k) => k).join(",")})`,
      { type: QueryTypes.SELECT }
    );
    const ids = permissionRows.map((p) => p.permission_id);
    if (!ids.length) return;

    await sequelize.query(
      `DELETE FROM permission_group_permissions WHERE permission_id IN (:ids)`,
      { replacements: { ids } }
    );
    await sequelize.query(
      `DELETE FROM role_permissions WHERE permission_id IN (:ids)`,
      { replacements: { ids } }
    );
  },
};
