"use strict";

const {
  safeDropTable,
  safeRemoveConstraint,
  safeRemoveIndex,
  dropEnumTypes,
} = require("../../../utils/migrationHelpers");
const { dropTablesInReverseOrder } = require("../tableRunner");
const { ISSUE_DOMAIN_TABLES } = require("./sections/11-issue-escalation-domain");
const eventParticipants = require("../tables/eventParticipants");
const departments = require("../tables/departments");
const mobileApkRolePermissions = require("../tables/mobileApkRolePermissions");
const mobileApkRoles = require("../tables/mobileApkRoles");
const attendancePermissionCategories = require("../tables/attendancePermissionCategories");
const issueReportingGuidelines = require("../tables/issueReportingGuidelines");
const issuePriorities = require("../tables/issuePriorities");

const EVENT_DOMAIN_ENUMS = [
  "enum_event_schedules_status",
  "enum_event_schedules_closure_status",
  "enum_event_attendances_attendance_status",
  "enum_event_attendances_check_in_method",
  "enum_check_in_logs_scan_type",
  "enum_check_in_logs_scan_result",
  "enum_event_closure_media_media_type",
];

/**
 * Drop entire schema in reverse dependency order (child → parent).
 * Safe to run on populated databases — uses existence checks throughout.
 */
async function down(queryInterface) {
  await safeDropTable(queryInterface, "notification_logs");
  await safeDropTable(queryInterface, "system_notification_settings");
  await safeDropTable(queryInterface, "system_portal_settings");

  await dropTable(queryInterface, issueReportingGuidelines);
  await dropTablesInReverseOrder(queryInterface, ISSUE_DOMAIN_TABLES);
  await dropTable(queryInterface, issuePriorities);

  await departments.usersDepartmentColumn.down(queryInterface);
  await dropTable(queryInterface, departments);

  await safeDropTable(queryInterface, "notifications");
  await eventParticipants.absenceCategoryForeignKey.down(queryInterface);
  await dropTable(queryInterface, attendancePermissionCategories);

  await safeDropTable(queryInterface, "user_attachments");
  await safeDropTable(queryInterface, "system_branding");
  await safeDropTable(queryInterface, "event_closure_media");

  await safeDropTable(queryInterface, "check_in_logs");
  await safeRemoveIndex(
    queryInterface,
    "event_attendances",
    "uq_event_attendances_user_id_schedule_id"
  );
  await safeDropTable(queryInterface, "event_attendances");
  await dropTable(queryInterface, eventParticipants);
  await safeDropTable(queryInterface, "event_schedules");
  await safeDropTable(queryInterface, "events");

  await dropTable(queryInterface, mobileApkRolePermissions);
  await safeDropTable(queryInterface, "structure_permission_groups");
  await safeDropTable(queryInterface, "user_permission_groups");
  await safeDropTable(queryInterface, "permission_group_permissions");
  await safeDropTable(queryInterface, "user_roles");
  await safeDropTable(queryInterface, "role_permissions");
  await safeRemoveConstraint(queryInterface, "attachments", "fk_attachments_users");
  await safeRemoveIndex(queryInterface, "users", "idx_users_apk_role");
  await safeDropTable(queryInterface, "users");
  await dropTable(queryInterface, mobileApkRoles);

  await safeDropTable(queryInterface, "permission_groups");
  await safeDropTable(queryInterface, "roles");
  await safeRemoveIndex(queryInterface, "permissions", "uq_permissions_resource_action");
  await safeDropTable(queryInterface, "permissions");
  await safeRemoveIndex(queryInterface, "structures", "idx_structures_parent_id_name");
  await safeDropTable(queryInterface, "structures");
  await safeDropTable(queryInterface, "attachments");

  await dropEnumTypes(queryInterface, [
    ...EVENT_DOMAIN_ENUMS,
    ...(eventParticipants.enumTypes || []),
  ]);
}

async function dropTable(queryInterface, tableDef) {
  const { dropTable: dropOne } = require("../tableRunner");
  await dropOne(queryInterface, tableDef);
}

module.exports = { down };
