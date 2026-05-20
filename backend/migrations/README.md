# Database migrations

## Layout

| Path | Purpose |
|------|---------|
| `20260601000001` … `20260601000011` | **Current** baseline migrations (run on fresh databases) |
| `../utils/migrationHelpers.js` | Shared column helpers and enum cleanup |
| `_archive/` | Legacy incremental migrations (historical reference only) |

The archived chain contained duplicate timestamps, event-level closure that was later moved to sessions, and a removed `participant_absence_permissions` table. The baseline set reflects the **final** schema aligned with `backend/models/`.

## Fresh database setup

```bash
cd backend

# Drop & recreate (development only)
npm run db:fresh

# Or step by step
npm run db:drop
npm run db:create
npm run migrate
npm run seed
```

If `migrate:undo:all` fails because `SequelizeMeta` lists old migration names, use `npm run db:fresh` instead of undo.

## Migration order

1. Foundation — attachments, structures, permissions, roles, permission groups  
2. Users & access links — users, role/group junction tables  
3. Events domain — events, schedules (with session closure), participants, attendances, check-in logs  
4. Session closure media  
5. System branding  
6. User attachments  
7. Attendance permission categories + absence columns on participants  
8. Notifications  
9. Departments + `users.department_id`  
10. Issue priorities (configurable escalation rules)  
11. Issue escalation domain (issues, escalations, resolutions, activity logs, attachment links)  
12. Issue mark / pending status  
13. Issue reporting guidelines (admin-configurable raise-issue checklist)  

Seeders (after migrate): `20260602000014-seed-issue-reporting-guideline-permissions.js`, `20260602000015-seed-default-issue-reporting-guidelines.js`

## Rollback

```bash
npm run migrate:undo        # last migration
npm run migrate:undo:all    # all baseline migrations (empty DB afterward)
```
