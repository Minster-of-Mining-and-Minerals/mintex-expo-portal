# Consolidated incremental migrations

These files were merged into the baseline schema (2026 refactor). **Do not run on new environments.**

| Archived file | Merged into |
|---------------|-------------|
| `20260602000012-add-issue-mark-and-pending-status.js` | `schema/tables/issues.js`, `issueActivityLogs.js` |
| `20260602000017-add-issue-user-assignment.js` | `schema/tables/issues.js`, `issueActivityLogs.js` |
| `20260602000018-create-issue-user-assignments.js` | `schema/tables/issueUserAssignments.js` |
| `20260602000019-add-priority-reopen-window.js` | `schema/tables/issuePriorities.js` |
| `20260602000022-add-issue-categories-and-ticketing.js` | `schema/tables/issueCategories.js`, `issues.js`; migration `20260601000011` |
| `20260601000013-add-issues-is-group-complaint.js` | `schema/tables/issues.js` (column + index) |
| `20260601000014-create-mobile-apk-roles.js` | `schema/tables/mobileApkRoles.js`, migration `20260601000002` (`users.apk_role`) |

Use `npm run db:fresh` with baseline migrations `20260601000001`–`00012` only.
