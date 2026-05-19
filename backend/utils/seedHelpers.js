"use strict";

const { v4: uuidv4 } = require("uuid");
const { QueryTypes } = require("sequelize");

const permKey = (resource, action) =>
  `${resource}:${action}`.toLowerCase();

async function fetchPermissionMap(sequelize) {
  const rows = await sequelize.query(
    `SELECT permission_id, resource, action FROM permissions WHERE is_active = true`,
    { type: QueryTypes.SELECT }
  );
  return new Map(rows.map((p) => [permKey(p.resource, p.action), p.permission_id]));
}

async function resolvePermissionIds(sequelize, pairs) {
  const map = await fetchPermissionMap(sequelize);
  const ids = [];
  for (const [resource, action] of pairs) {
    const id = map.get(permKey(resource, action));
    if (id) ids.push(id);
    else console.warn(`[seed] Missing permission ${resource}:${action}`);
  }
  return ids;
}

async function grantRolePermissions(queryInterface, roleId, permissionIds) {
  if (!permissionIds.length) return 0;
  const sequelize = queryInterface.sequelize;
  const now = new Date();
  const existing = await sequelize.query(
    `SELECT permission_id FROM role_permissions WHERE role_id = :roleId`,
    { replacements: { roleId }, type: QueryTypes.SELECT }
  );
  const linked = new Set(existing.map((r) => r.permission_id));
  const rows = permissionIds
    .filter((id) => !linked.has(id))
    .map((permission_id) => ({
      role_permission_id: uuidv4(),
      role_id: roleId,
      permission_id,
      is_active: true,
      created_at: now,
      updated_at: now,
    }));
  if (rows.length) await queryInterface.bulkInsert("role_permissions", rows);
  return rows.length;
}

async function grantGroupPermissions(queryInterface, groupId, permissionIds) {
  if (!permissionIds.length) return 0;
  const sequelize = queryInterface.sequelize;
  const now = new Date();
  const existing = await sequelize.query(
    `SELECT permission_id FROM permission_group_permissions WHERE permission_group_id = :groupId`,
    { replacements: { groupId }, type: QueryTypes.SELECT }
  );
  const linked = new Set(existing.map((r) => r.permission_id));
  const rows = permissionIds
    .filter((id) => !linked.has(id))
    .map((permission_id) => ({
      permission_group_id: groupId,
      permission_id,
      created_at: now,
    }));
  if (rows.length) await queryInterface.bulkInsert("permission_group_permissions", rows);
  return rows.length;
}

async function rowExists(sequelize, sql, replacements) {
  const [row] = await sequelize.query(sql, {
    replacements,
    type: QueryTypes.SELECT,
  });
  return Boolean(row);
}

module.exports = {
  permKey,
  fetchPermissionMap,
  resolvePermissionIds,
  grantRolePermissions,
  grantGroupPermissions,
  rowExists,
};
