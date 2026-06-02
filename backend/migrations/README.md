# Database migrations

## Layout

```
migrations/
  schema/
    tableRunner.js       # createTable / dropTable helpers
    tables/              # one complete definition per table (source of truth)
    README.md
  20260601000001 … 00013   # domain migrations (orchestration only)
  _archive/                # legacy / superseded migrations (not run)
```

| Path | Purpose |
|------|---------|
| `schema/tables/*.js` | **Complete** table definitions (columns, indexes, enums) |
| `20260601000001` … `00013` | Baseline domain migrations for fresh databases |
| `../utils/migrationHelpers.js` | Shared timestamps and enum cleanup |
| `_archive/` | Historical migrations (reference only) |
| `_archive/consolidated-incrementals/` | Former `addColumn` migrations merged into baseline |

Incremental `addColumn` / `ADD VALUE` migrations are **not** used anymore. Changes belong in the table schema file under `schema/tables/`.

## Fresh database setup

```bash
cd backend

# Recommended for development (drop, create, migrate, seed)
npm run db:fresh

# Or step by step
npm run db:drop
npm run db:create
npm run migrate
npm run seed
```

### Existing local databases

If you previously ran migrations `20260602000012`, `00017`, `00018`, or `00019`, those files were consolidated into `00010` / `00011`. SequelizeMeta may still list them.

**Use a fresh database** so the baseline matches the schema:

```bash
npm run db:fresh
```

If `migrate:undo:all` fails because `SequelizeMeta` lists removed migration names, use `db:fresh` instead of undo.

## Migration order

1. Foundation — attachments, structures, permissions, roles, permission groups  
2. Users & access links — users, role/group junction tables  
3. Events domain — events, schedules, **event_participants** (full schema), attendances, check-in logs  
4. Session closure media  
5. System branding  
6. User attachments  
7. Attendance permission categories + FK on `event_participants.absence_permission_category_id`  
8. Notifications  
9. Departments + `users.department_id`  
10. Issue priorities (incl. reopen window)  
11. Issue domain — issues, assignments, escalations, resolutions, activity logs  
12. Issue reporting guidelines  

Seeders (after migrate): permissions, priorities, guidelines, demo data, etc. (see `backend/seeders/`).

## Rollback

```bash
npm run migrate:undo        # last migration
npm run migrate:undo:all    # all baseline migrations (empty DB afterward)
```

## Aligning with Sequelize models

When you change `backend/models/`, update the matching file in `migrations/schema/tables/` (or the inline definition in the domain migration). The schema file and model should always agree.
