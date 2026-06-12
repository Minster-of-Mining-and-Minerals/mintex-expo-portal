# Database migrations

## Layout

```
migrations/
  20260701000001-baseline-schema.js   # Single production baseline (full schema)
  schema/
    baseline/
      index.js                        # up/down orchestration
      down.js                         # reverse-order rollback (FK-safe)
      sections/                       # 13 dependency-ordered sections
    tableRunner.js                    # idempotent createTable / dropTable
    tables/                           # one complete definition per table
  _archive/
    legacy-202606/                    # superseded 16-migration chain
    consolidated-incrementals/        # historical incrementals (reference)
docs/
  MIGRATION_AUDIT_REPORT.md           # full refactor audit
```

## Fresh database

```bash
cd backend
npm run db:fresh
```

Or:

```bash
npm run db:drop && npm run db:create && npm run migrate && npm run seed
```

Only **one** migration runs: `20260701000001-baseline-schema.js`.

## Existing databases (already on legacy migrations)

Do **not** run baseline DDL if tables already exist. See **Section K** in `docs/MIGRATION_AUDIT_REPORT.md` for SequelizeMeta acknowledgment SQL.

For local dev, prefer `npm run db:fresh`.

## Rollback

```bash
npm run migrate:undo        # drops entire schema (single baseline)
```

Rollback uses existence checks and drops child tables before parents. See `schema/baseline/down.js`.

## Schema changes

1. Update the matching file in `migrations/schema/tables/`.
2. Update the matching section in `migrations/schema/baseline/sections/`.
3. For production DBs already deployed, add a **new** forward migration (do not edit baseline after release).

## Idempotency

All baseline operations use helpers from `utils/migrationHelpers.js` (`safeCreateTable`, `safeAddConstraint`, etc.) so re-runs skip existing objects.

## Aligning with Sequelize models

When you change `backend/models/`, update the matching `schema/tables/` file and baseline section. Model and migration must agree.
