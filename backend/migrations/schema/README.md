# Table schema definitions

Each file under `tables/` is the **complete, authoritative** definition for one database table (columns, indexes, constraints, and PostgreSQL enum types to drop on rollback).

Domain migration files call `tableRunner` and run tables in foreign-key order.

## Goals

| Goal | How |
|------|-----|
| **Clean** | One file per table; no scattered `addColumn` migrations |
| **Maintainable** | Change the model → update one schema file |
| **Consistent** | Same pattern for every table |
| **Easy to reset** | `npm run db:fresh` rebuilds from baseline only |

## Table modules

| File | Table |
|------|--------|
| `attendancePermissionCategories.js` | `attendance_permission_categories` |
| `departments.js` | `departments` (+ `usersDepartmentColumn` alter) |
| `eventParticipants.js` | `event_participants` (+ `absenceCategoryForeignKey` in migration 07) |
| `issuePriorities.js` | `issue_priorities` |
| `issueCategories.js` | `issue_categories` |
| `issues.js` | `issues` (ticket_number: `ALDAB-YYYY-RANDOM6`, `is_group_complaint`) |
| `issueUserAssignments.js` | `issue_user_assignments` |
| `issueAttachments.js` | `issue_attachments` |
| `issueEscalations.js` | `issue_escalations` |
| `issueEscalationAttachments.js` | `issue_escalation_attachments` |
| `issueResolutions.js` | `issue_resolutions` |
| `issueResolutionAttachments.js` | `issue_resolution_attachments` |
| `issueActivityLogs.js` | `issue_activity_logs` |
| `issueReportingGuidelines.js` | `issue_reporting_guidelines` |
| `mobileApkRoles.js` | `mobile_apk_roles` |
| `mobileApkRolePermissions.js` | `mobile_apk_role_permissions` |

Other tables (attachments, structures, events, users junction tables, etc.) are defined inline in their domain migration until extracted the same way. **New tables must** use `schema/tables/`.

## Deferred constraints

When migration order requires a table to exist before a foreign key target:

1. Define the column in the schema file without `references`, or with references to an already-created table.
2. Export an `*.ForeignKey` helper (see `eventParticipants.absenceCategoryForeignKey`, `departments.usersDepartmentColumn`).
3. Apply it in the migration that creates the referenced table.

## Adding a new table

1. Create `schema/tables/myTable.js` exporting `{ tableName, columns, indexes?, constraints?, enumTypes? }`.
2. Add `createTable` / `dropTable` to the appropriate numbered domain migration (or add `00013` if a new domain is needed).
3. Mirror the definition in `backend/models/`.

Do **not** add follow-up `addColumn` migrations for the same table.
