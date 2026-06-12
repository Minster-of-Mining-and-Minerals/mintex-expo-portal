"use strict";

const { QueryTypes } = require("sequelize");

/**
 * Baseline mobile APK role permissions.
 * Web roles / permission groups can grant additional keys per user.
 */
const ROLE_PERMISSIONS = {
  admin: [
    ["check_in", "manual"],
    ["check_in", "qr"],
    ["check_in", "read_logs"],
    ["check_in", "read_status"],
    ["check_in", "read_stats"],
    ["event_schedules", "receive_session_link"],
    ["event_participants", "update_invitation"],
    ["session_closure", "access"],
    ["session_closure", "upload_photos"],
    ["session_closure", "view_submissions"],
  ],
  event_manager: [
    ["event_schedules", "receive_session_link"],
    ["event_participants", "update_invitation"],
    ["check_in", "read_logs"],
    ["check_in", "read_status"],
    ["check_in", "read_stats"],
    ["session_closure", "access"],
    ["session_closure", "upload_photos"],
    ["session_closure", "view_submissions"],
  ],
  agent: [
    ["event_schedules", "receive_session_link"],
    ["event_participants", "read"],
    ["check_in", "manual"],
    ["check_in", "qr"],
    ["session_closure", "view_submissions"],
  ],
};

module.exports = {
  async up(queryInterface) {
    const sequelize = queryInterface.sequelize;
    const now = new Date();

    for (const [apkRole, pairs] of Object.entries(ROLE_PERMISSIONS)) {
      for (const [resource, action] of pairs) {
        const [permission] = await sequelize.query(
          `SELECT permission_id FROM permissions
           WHERE LOWER(resource) = LOWER(:resource)
             AND LOWER(action) = LOWER(:action)
             AND is_active = true
           LIMIT 1`,
          {
            replacements: { resource, action },
            type: QueryTypes.SELECT,
          }
        );

        if (!permission?.permission_id) continue;

        const [existing] = await sequelize.query(
          `SELECT apk_role FROM mobile_apk_role_permissions
           WHERE apk_role = :apkRole AND permission_id = :permissionId
           LIMIT 1`,
          {
            replacements: {
              apkRole,
              permissionId: permission.permission_id,
            },
            type: QueryTypes.SELECT,
          }
        );

        if (existing) continue;

        await queryInterface.bulkInsert("mobile_apk_role_permissions", [
          {
            apk_role: apkRole,
            permission_id: permission.permission_id,
            created_at: now,
          },
        ]);
      }
    }
  },

  async down(queryInterface) {
    const sequelize = queryInterface.sequelize;

    for (const [apkRole, pairs] of Object.entries(ROLE_PERMISSIONS)) {
      for (const [resource, action] of pairs) {
        const [permission] = await sequelize.query(
          `SELECT permission_id FROM permissions
           WHERE LOWER(resource) = LOWER(:resource)
             AND LOWER(action) = LOWER(:action)
           LIMIT 1`,
          {
            replacements: { resource, action },
            type: QueryTypes.SELECT,
          }
        );
        if (!permission?.permission_id) continue;

        await queryInterface.bulkDelete(
          "mobile_apk_role_permissions",
          {
            apk_role: apkRole,
            permission_id: permission.permission_id,
          },
          {}
        );
      }
    }
  },
};
