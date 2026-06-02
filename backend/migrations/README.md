# Database migrations

## Layout

```
migrations/
  schema/
    tableRunner.js       # createTable / dropTable helpers
    tables/              # one complete definition per table (source of truth)
    README.md
  20260601000001 … 00012   # baseline domain migrations (orchestration only)
  _archive/                # legacy / superseded migrations (not run by CLI)
```

| Path | Purpose |
|------|---------|
| `schema/tables/*.js` | **Complete** table definitions (columns, indexes, enums) |
| `20260601000001` … `00012` | Baseline migrations for fresh databases |
| `../utils/migrationHelpers.js` | Shared timestamps and enum cleanup |
| `_archive/` | Historical migrations (reference only) |
| `_archive/consolidated-incrementals/` | Former incremental migrations merged into baseline |

Incremental `addColumn` migrations are **not** used. Schema changes belong in `schema/tables/` and the matching baseline migration.

## Baseline migration order

| # | File | Creates |
|---|------|---------|
| 01 | `create-foundation-tables` | attachments, structures, permissions, roles, permission_groups |
| 02 | `create-users-and-access-links` | mobile_apk_roles, mobile_apk_role_permissions, users (+ apk_role), role_permissions, user_roles, permission_group_permissions, user_permission_groups, structure_permission_groups |
| 03 | `create-events-domain` | events, event_schedules, event_participants, event_attendances, check_in_logs |
| 04 | `create-session-closure-media` | session closure media tables |
| 05 | `create-system-branding` | system_branding |
| 06 | `create-user-attachments` | user_attachments |
| 07 | `create-attendance-permission-categories` | attendance_permission_categories + FK on event_participants |
| 08 | `create-notifications` | notifications |
| 09 | `create-departments` | departments + users.department_id |
| 10 | `create-issue-priorities` | issue_priorities |
| 11 | `create-issue-escalation-domain` | issue_categories, issues (incl. is_group_complaint), attachments, escalations, resolutions, activity logs, user assignments |
| 12 | `create-issue-reporting-guidelines` | issue_reporting_guidelines |
| 13 | `create-mobile-apk-role-permissions` | `mobile_apk_role_permissions` (upgrade-only if missing; included in 00002 on fresh DB) |

Parent tables are always created before child tables. Junction tables run after both sides exist.

## Fresh database setup

```bash
cd backend
npm run db:fresh
```

Or step by step:

```bash
npm run db:drop
npm run db:create
npm run migrate
npm run seed
```

### Upgrading old databases

If `SequelizeMeta` lists removed migration names (`20260601000013`, `20260601000014`, old incrementals, etc.), use **`npm run db:fresh`** for local development rather than incremental undo.

## Rollback

```bash
npm run migrate:undo        # last migration
npm run migrate:undo:all    # all 12 baseline migrations
```

Tables drop in **reverse** dependency order inside each migration via `dropTablesInReverseOrder` / explicit `down()` ordering.

## Aligning with Sequelize models

When you change `backend/models/`, update the matching file in `migrations/schema/tables/` (or the inline definition in the domain migration). The schema file and model must agree.
