# Database seeders

Shared helpers: `utils/seedHelpers.js` (not loaded as seeders by Sequelize CLI).

## Execution order

| # | Seeder | Purpose |
|---|--------|---------|
| 01 | `seed-permissions` | All application permissions (issues, priorities, categories, guidelines included) |
| 02 | `seed-demo-users` | Admin user, Super Admin & User roles, grants all permissions to Super Admin |
| 03 | `seed-attendance-permission-categories` | Absence justification categories |
| 04 | `seed-structure-staff-permission-groups` | Per-structure staff groups + demo staff users |
| 05 | `seed-demo-events` | Sample events/schedules/attendance (optional demo) |
| 06 | `seed-dashboard-demo-data` | Large dashboard analytics dataset (optional) |
| 08 | `seed-issue-priorities` | Default issue priority levels |
| 09 | `seed-issue-categories` | Default issue categories (**before demo issues**) |
| 11 | `seed-default-issue-reporting-guidelines` | Default raise-issue checklist |
| 12 | `seed-department-sector-users` | Per-department staff users |
| 13 | `seed-system-branding-defaults` | Landing page branding |
| 14 | `seed-demo-issues` | Demo issues across departments (ticket numbers use `ALDAB-YYYY-RANDOM6`) |
| 15 | `seed-grant-group-complaint-to-super-admin` | Grants `group_complaint` permissions to Super Admin role |
| 16 | `seed-group-complaint-create-permission` | Ensures `group_complaint:create` exists and grants it to Super Admin (existing DBs) |
| 17 | `seed-mobile-apk-roles` | Seeds static APK roles: admin, event_manager, agent |
| 18 | `seed-grant-mobile-apk-roles-to-super-admin` | Grants `mobile_apk_roles` permissions to Super Admin role |

Former seeders `07` (issue permissions), `14` (guideline permissions), and `24` (category permissions) are merged into `01` and archived under `seeders/_archive/`.

## Commands

```bash
cd backend
npm run seed
npm run seed:undo
npm run db:fresh    # drop + create + migrate + seed

npx sequelize-cli db:seed --seed 20260602000001-seed-permissions.js
```

## Default credentials

- **Admin:** `admin@gmail.com` / `password`
- **Structure staff:** `staff1.<structure_id>@structure-staff.demo.local` / `password`

## Idempotency

- Permissions use `ignoreDuplicates` or existence checks.
- Users, roles, categories, and guidelines skip or upsert when data already exists.
- Safe to re-run `npm run seed` after partial failures.
