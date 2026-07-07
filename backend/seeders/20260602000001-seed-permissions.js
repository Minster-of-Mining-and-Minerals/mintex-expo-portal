"use strict";
const { v4: uuidv4 } = require("uuid");

module.exports = {
  async up(queryInterface, Sequelize) {
    const now = new Date();

    const permissions = [
      // Dashboard Access
      { resource: "dashboard", action: "view" },

      // User Management
      { resource: "users", action: "create" },
      { resource: "users", action: "read" },
      { resource: "users", action: "update" },
      { resource: "users", action: "delete" },
      { resource: "users", action: "assign_role" },

      // Permission Management
      { resource: "permissions", action: "read" },
      { resource: "permissions", action: "update" },

      // Permission Group Management
      { resource: "permission_groups", action: "create" },
      { resource: "permission_groups", action: "read" },
      { resource: "permission_groups", action: "update" },
      { resource: "permission_groups", action: "delete" },
      { resource: "permission_groups", action: "assign_permission" },
      { resource: "permission_groups", action: "remove_permission" },
      { resource: "permission_groups", action: "add_user" },
      { resource: "permission_groups", action: "remove_user" },
      { resource: "permission_groups", action: "add_structure" },
      { resource: "permission_groups", action: "remove_structure" },

      // Role Management
      { resource: "roles", action: "create" },
      { resource: "roles", action: "read" },
      { resource: "roles", action: "update" },
      { resource: "roles", action: "delete" },
      { resource: "roles", action: "assign_permission" },

      // System branding (theme + logo)
      { resource: "system_branding", action: "read" },
      { resource: "system_branding", action: "update" },

      // Notification delivery settings
      { resource: "notification_settings", action: "read" },
      { resource: "notification_settings", action: "update" },
      { resource: "notification_logs", action: "read" },

      // Public portal settings
      { resource: "portal_settings", action: "read" },
      { resource: "portal_settings", action: "update" },

      // Structure Management
      { resource: "structures", action: "create" },
      { resource: "structures", action: "read" },
      { resource: "structures", action: "update" },
      { resource: "structures", action: "delete" },

      // Department Management (per structure)
      { resource: "departments", action: "create" },
      { resource: "departments", action: "read" },
      { resource: "departments", action: "update" },
      { resource: "departments", action: "delete" },
      { resource: "departments", action: "assign_users" },

      // Event Management
      { resource: "events", action: "create" },
      { resource: "events", action: "read" },
      { resource: "events", action: "update" },
      { resource: "events", action: "delete" },
      { resource: "events", action: "toggle_status" },

      // Event Schedule Management
      { resource: "event_schedules", action: "create" },
      { resource: "event_schedules", action: "read" },
      { resource: "event_schedules", action: "update" },
      { resource: "event_schedules", action: "delete" },
      { resource: "event_schedules", action: "update_status" },
      { resource: "event_schedules", action: "receive_session_link" },
      { resource: "event_schedules", action: "auto_present" },

      // Event Participant Management
      { resource: "event_participants", action: "register" },
      { resource: "event_participants", action: "read" },
      { resource: "event_participants", action: "update_invitation" },
      { resource: "event_participants", action: "remove" },
      { resource: "event_participants", action: "view_qr" },

      // Check-In Management
      { resource: "check_in", action: "qr" },
      { resource: "check_in", action: "manual" },
      { resource: "check_in", action: "read_logs" },
      { resource: "check_in", action: "read_status" },
      { resource: "check_in", action: "read_stats" },

      // Event Attendance (legacy)
      { resource: "event_attendance", action: "create" },
      { resource: "event_attendance", action: "read" },
      { resource: "event_attendance", action: "update" },

      // Session Closure Phase (per schedule/session)
      { resource: "session_closure", action: "access" },
      { resource: "session_closure", action: "upload_recording" },
      { resource: "session_closure", action: "upload_photos" },
      { resource: "session_closure", action: "close" },
      { resource: "session_closure", action: "view_submissions" },

      // Absence permission (post-completion, attendance_status stays ABSENT)
      { resource: "absence_permission", action: "read" },
      { resource: "absence_permission", action: "grant" },

      // Attendance permission categories (administration)
      { resource: "attendance_permission_category", action: "read" },
      { resource: "attendance_permission_category", action: "create" },
      { resource: "attendance_permission_category", action: "update" },
      { resource: "attendance_permission_category", action: "delete" },

      // Issue / complaint management
      { resource: "issues", action: "create" },
      { resource: "issues", action: "read" },
      { resource: "issues", action: "read_all" },
      { resource: "issues", action: "update" },
      { resource: "issues", action: "escalate" },
      { resource: "issues", action: "assign" },
      { resource: "issues", action: "resolve" },
      { resource: "issues", action: "close" },
      { resource: "issues", action: "reopen" },
      { resource: "issue_priorities", action: "create" },
      { resource: "issue_priorities", action: "read" },
      { resource: "issue_priorities", action: "update" },
      { resource: "issue_priorities", action: "delete" },
      { resource: "issue_categories", action: "create" },
      { resource: "issue_categories", action: "read" },
      { resource: "issue_categories", action: "update" },
      { resource: "issue_categories", action: "delete" },
      { resource: "issue_reporting_guidelines", action: "create" },
      { resource: "issue_reporting_guidelines", action: "read" },
      { resource: "issue_reporting_guidelines", action: "update" },
      { resource: "issue_reporting_guidelines", action: "delete" },

      // Group complaint handling (isolated workflow)
      { resource: "group_complaint", action: "access" },
      { resource: "group_complaint", action: "create" },
      { resource: "group_complaint", action: "resolve" },

      // Mobile APK role management (static roles only)
      { resource: "mobile_apk_roles", action: "read" },
      { resource: "mobile_apk_roles", action: "assign" },
    ];

    for (const perm of permissions) {
      try {
        await queryInterface.bulkInsert(
          "permissions",
          [
            {
              permission_id: uuidv4(),
              resource: perm.resource,
              action: perm.action,
              is_active: true,
              created_at: now,
              updated_at: now,
            },
          ],
          { ignoreDuplicates: true }
        );
      } catch (error) {
        if (error.name === "SequelizeUniqueConstraintError") {
          console.log(
            `Permission ${perm.resource}:${perm.action} already exists, skipping...`
          );
          continue;
        }
        throw error;
      }
    }
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete("permissions", null, {});
  },
};
