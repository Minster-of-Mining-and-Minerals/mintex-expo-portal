# Migration Audit Report

Generated: 2026-06-12  
Scope: `backend/migrations/` and `backend/seeders/`

---

## Executive Summary

The project had **16 active Sequelize migrations** (June 2026 baseline + 2 notification patch migrations). Incremental fix migrations were already partially consolidated into `migrations/schema/tables/`, with older incrementals archived under `_archive/consolidated-incrementals/`.

**Refactor outcome:**

| Before | After |
|--------|-------|
| 16 migration files | **1** baseline migration (`20260701000001-baseline-schema.js`) |
| 3 corrective/patch migrations | Merged into baseline sections |
| Non-idempotent `up()`/`down()` | Idempotent helpers + ordered rollback |
| Legacy 16 files | Archived to `_archive/legacy-202606/` |

---

## A. Removed / Archived Migrations

| File | Reason |
|------|--------|
| `20260601000001-create-foundation-tables.js` | Replaced by baseline section `01-foundation` |
| `20260601000002-create-users-and-access-links.js` | Replaced by section `02-users-and-access` |
| `20260601000003-create-events-domain.js` | Replaced by section `03-events-domain` |
| `20260601000004-create-session-closure-media.js` | Replaced by section `04-session-closure-media` |
| `20260601000005-create-system-branding.js` | Replaced by section `05-system-branding` |
| `20260601000006-create-user-attachments.js` | Replaced by section `06-user-attachments` |
| `20260601000007-create-attendance-permission-categories.js` | Replaced by section `07-attendance-permission-categories` |
| `20260601000008-create-notifications.js` | Replaced by section `08-in-app-notifications` |
| `20260601000009-create-departments.js` | Replaced by section `09-departments` |
| `20260601000010-create-issue-priorities.js` | Replaced by section `10-issue-priorities` |
| `20260601000011-create-issue-escalation-domain.js` | Replaced by section `11-issue-escalation-domain` |
| `20260601000012-create-issue-reporting-guidelines.js` | Replaced by section `12-issue-reporting-guidelines` |
| `20260601000013-create-mobile-apk-role-permissions.js` | **Redundant** — table already created in 00002; upgrade-only guard |
| `20260601000014-add-structure-location.js` | **Corrective** — merged into `structures.location` in section 01 |
| `20260613000001-create-notification-settings-and-logs.js` | Replaced by section `13-notification-settings-and-logs` |
| `20260614000001-add-sms-gateway-log-payloads.js` | **Corrective** — merged into section 13 (`request_payload`, `response_payload`, `SMS_GATEWAY` default) |

All archived under: `migrations/_archive/legacy-202606/`

Previously archived (unchanged): `migrations/_archive/consolidated-incrementals/` (7 incremental migrations merged into schema tables during prior consolidation).

---

## B. Merged Migrations

| Original | Merged into | Changes absorbed |
|----------|-------------|------------------|
| `20260601000014-add-structure-location.js` | `schema/baseline/sections/01-foundation.js` | `structures.location VARCHAR(500) NULL` |
| `20260601000013-create-mobile-apk-role-permissions.js` | `schema/baseline/sections/02-users-and-access.js` | `mobile_apk_role_permissions` (already in 00002) |
| `20260614000001-add-sms-gateway-log-payloads.js` | `schema/baseline/sections/13-notification-settings-and-logs.js` | `notification_logs.request_payload`, `response_payload`; default `sms_provider = SMS_GATEWAY` |
| `_archive/consolidated-incrementals/*` (7 files) | `schema/tables/issues.js`, `issuePriorities.js`, `issueUserAssignments.js`, `issueCategories.js`, `mobileApkRoles.js`, etc. | Issue ticketing, group complaints, user assignments, priority reopen window, PENDING status, mobile APK roles |

---

## C. Dependency Problems Found

### Resolved ordering (baseline `up()`)

```
attachments, structures, permissions, roles, permission_groups
  → mobile_apk_roles, users, role_permissions, user_roles, junction tables, mobile_apk_role_permissions
  → events, event_schedules, event_participants, event_attendances, check_in_logs
  → event_closure_media, system_branding, user_attachments
  → attendance_permission_categories → FK on event_participants
  → notifications, departments → users.department_id
  → issue_priorities → issue domain (9 tables) → issue_reporting_guidelines
  → system_notification_settings, notification_logs
```

### Circular references

| Relationship | Resolution |
|--------------|------------|
| `attachments.uploaded_by` → `users` while `users.profile_image_attachment_id` → `attachments` | **Deferred FK**: attachments created without `uploaded_by` FK; constraint added after `users` table exists (section 02) |
| `structures.parent_id` → `structures` | Self-reference; allowed at create time (PostgreSQL) |
| `departments.parent_id` → `departments` | Self-reference; allowed at create time |

### Invalid / missing references

None found in final schema. All FK targets exist before constraints are applied.

### Intentionally omitted (by design)

| Item | Notes |
|------|-------|
| `issue_ticket_number_seq` sequence | Removed; ticket numbers are app-generated (`ALDAB-YYYY-RANDOM6`) |
| Incremental data backfills from old migrations | Not in baseline; existing upgraded DBs retain data; fresh installs use seeders |

---

## D. Rollback Problems Fixed

| Issue | Fix |
|-------|-----|
| FK violations on `migrate:undo:all` | Unified `schema/baseline/down.js` drops children before parents |
| Missing existence checks | `safeDropTable`, `safeRemoveConstraint`, `safeRemoveIndex`, `safeRemoveColumn` in `utils/migrationHelpers.js` |
| Enum types left after table drop | Explicit `dropEnumTypes()` after event domain tables |
| `event_participants` absence FK blocks category drop | `absenceCategoryForeignKey.down()` runs before dropping `attendance_permission_categories` |
| `users.department_id` blocks department drop | `usersDepartmentColumn.down()` runs before dropping `departments` |
| `attachments_uploaded_by_fkey` blocks user drop | Constraint removed before dropping `users` |

### Rollback order (baseline `down()`)

1. `notification_logs`, `system_notification_settings`
2. Issue reporting guidelines
3. Issue domain (reverse): user_assignments → … → categories
4. `issue_priorities`
5. `users.department_id` column removed
6. `departments`
7. `notifications`
8. `event_participants` absence FK removed
9. `attendance_permission_categories`
10. `user_attachments`, `system_branding`, `event_closure_media`
11. `check_in_logs`, `event_attendances`, `event_participants`, `event_schedules`, `events`
12. Access junction tables, `attachments` FK, `users`, `mobile_apk_roles`
13. `permission_groups`, `roles`, `permissions`, `structures`, `attachments`
14. PostgreSQL enum types

---

## E. Final Migration Order

| # | File | Action |
|---|------|--------|
| 1 | `20260701000001-baseline-schema.js` | Creates full schema (13 internal sections) |

Internal section order documented in `migrations/schema/baseline/index.js`.

---

## F. Idempotency Protection

Added to `utils/migrationHelpers.js`:

- `tableExists`, `columnExists`, `indexExists`, `constraintExists`, `enumTypeExists`
- `safeCreateTable`, `safeDropTable`, `safeAddColumn`, `safeRemoveColumn`
- `safeAddIndex`, `safeRemoveIndex`, `safeAddConstraint`, `safeRemoveConstraint`

`schema/tableRunner.js` uses safe create/drop wrappers. Deferred hooks (`absenceCategoryForeignKey`, `usersDepartmentColumn`) use safe add/remove.

---

## G. Naming Standardization (new baseline)

| Object type | Convention | Examples applied in baseline |
|-------------|------------|------------------------------|
| Tables | `snake_case`, plural | `notification_logs`, `event_participants` |
| Columns | `snake_case` | `request_payload`, `department_id` |
| Indexes | `idx_<table>_<columns>` | `idx_notification_logs_channel` |
| Unique indexes | `uq_<table>_<columns>` | `uq_permissions_resource_action` |
| Foreign keys | `fk_<table>_<ref>` | `fk_attachments_users` |

Legacy auto-generated constraint names (e.g. `event_participants_absence_category_id_fkey`) are **retained** where they already exist in production to avoid rename migrations.

---

## H. Seed Refactoring

| Seeder | Action |
|--------|--------|
| `20260613000001-seed-notification-permissions.js` | **Archived** — duplicate of permissions already in `20260602000001-seed-permissions.js` (lines 46–49) |
| Active seeders (11) | Already use idempotent `SELECT … LIMIT 1` / upsert patterns |

Recommended seed order unchanged (`db:seed:all`).

---

## I. Schema Dependency Diagram (text)

```
attachments ─────────────────────────────────────────────┐
structures ──┬── roles                                    │
             ├── events ── event_schedules ──┬── event_participants ── check_in_logs
             │                               ├── event_attendances
             │                               └── event_closure_media
             ├── departments ── (users.department_id)
             └── issue_escalations / issues / …

permissions ──┬── role_permissions ── roles
              ├── permission_group_permissions ── permission_groups
              ├── mobile_apk_role_permissions ── mobile_apk_roles ── users.apk_role
              └── user_permission_groups / structure_permission_groups

users ──┬── user_roles
        ├── user_attachments
        ├── notifications (in-app)
        ├── notification_logs.created_by
        └── issue domain (raised_by, assigned_to, etc.)

issue_priorities ── issues ──┬── issue_attachments
issue_categories ────────────�├── issue_escalations ── issue_escalation_attachments
                             ├── issue_resolutions ── issue_resolution_attachments
                             ├── issue_activity_logs
                             └── issue_user_assignments

system_branding ── attachments (logo)
system_notification_settings (singleton)
notification_logs
issue_reporting_guidelines
attendance_permission_categories ── event_participants.absence_permission_category_id
```

---

## J. Data Safety

| Risk | Status |
|------|--------|
| Column/table drops in refactor | **None** — schema preserved; only migration orchestration changed |
| `20260614000001` UPDATE for `sms_provider` | Absorbed as default on fresh install; existing DBs already migrated |
| Production data loss | **Not applicable** to this refactor |

---

## K. Remaining Manual Actions

### For **existing databases** (already ran legacy 16 migrations)

SequelizeMeta lists archived migration names. Do **not** run baseline on a populated DB without acknowledgment.

**Option A — Development reset (recommended locally):**

```bash
cd backend
npm run db:fresh
```

**Option B — Production / staging (schema already complete):**

1. Verify schema matches baseline (compare `\d+` output or use a schema diff tool).
2. Record baseline as applied without re-running DDL:

```sql
INSERT INTO "SequelizeMeta" (name)
VALUES ('20260701000001-baseline-schema.js')
ON CONFLICT DO NOTHING;
```

3. Optionally remove legacy rows from `SequelizeMeta` (cosmetic only):

```sql
DELETE FROM "SequelizeMeta"
WHERE name LIKE '202606%';
```

**Option C — New deployment (empty database):**

```bash
npm run migrate   # runs single baseline migration
npm run seed
```

### Verify rollback (non-production)

```bash
npx sequelize-cli db:migrate:undo
```

Should drop entire schema cleanly via `schema/baseline/down.js`.

---

## M. Verification Run (2026-06-12)

Executed against local `development` database (`gemsdb`):

| Step | Command | Result |
|------|---------|--------|
| Fresh install | `npm run db:fresh` | **PASS** — 1 migration, 9 seeders |
| Rollback | `npm run migrate:undo` | **PASS** — baseline reverted in 0.2s, no FK errors |
| Re-migrate | `npm run migrate` | **PASS** — baseline re-applied |
| Re-seed | `npm run seed` | **PASS** — all 9 seeders idempotent |
| Attendance CSV | `npm run seed:attendance-users:all:apply` | **PARTIAL** — 322 central + 1,539 sector users; 12 rows skipped (invalid phone/email) |

**Post-seed counts:** ~1,862 users, 11 structures (1 Central + 10 child subcities auto-created).

**Note:** Attendance CSV import requires a root **Central** structure before running (created manually in this verification run). Consider adding a `seed-structures` bootstrap seeder for fresh installs.

---

## L. Files Delivered

| Deliverable | Path |
|-------------|------|
| Baseline migration | `migrations/20260701000001-baseline-schema.js` |
| Baseline orchestration | `migrations/schema/baseline/index.js` |
| Rollback logic | `migrations/schema/baseline/down.js` |
| Section modules | `migrations/schema/baseline/sections/01-*.js` … `13-*.js` |
| Idempotent helpers | `utils/migrationHelpers.js` |
| Table runner (updated) | `migrations/schema/tableRunner.js` |
| Legacy archive | `migrations/_archive/legacy-202606/` |
| This report | `docs/MIGRATION_AUDIT_REPORT.md` |
