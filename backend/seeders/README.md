# Database seeders

Shared helpers: `utils/seedHelpers.js` (not loaded as seeders by Sequelize CLI).

## Execution order

| # | Seeder | Purpose |
|---|--------|---------|
| 01 | `seed-permissions` | All application permissions (issues, group_complaint, mobile_apk_roles, etc.) |
| 02 | `seed-demo-users` | Admin user, Super Admin & User roles; **grants all permissions to Super Admin** |
| 03 | `seed-attendance-permission-categories` | Absence justification categories |
| 04 | `seed-structure-staff-permission-groups` | Per-structure staff groups + demo staff users |
| 05 | `seed-demo-events` | Sample events/schedules/attendance (optional demo) |
| 06 | `seed-dashboard-demo-data` | Large dashboard analytics dataset (optional) |
| 07 | `seed-issue-priorities` | Default issue priority levels |
| 08 | `seed-issue-categories` | Default issue categories (**before demo issues**) |
| 09 | `seed-default-issue-reporting-guidelines` | Default raise-issue checklist |
| 10 | `seed-department-sector-users` | Per-department staff users |
| 11 | `seed-system-branding-defaults` | Landing page branding |
| 12 | `seed-demo-issues` | Demo issues across departments (ticket numbers use `ALDAB-YYYY-RANDOM6`) |
| 13 | `seed-mobile-apk-roles` | Static APK roles: admin, event_manager, agent |

Former grant seeders (`15` group_complaint, `16` group_complaint:create, `18` mobile_apk_roles) are **archived** — `02` already links every permission to Super Admin on fresh installs.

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
- Users, roles, categories, guidelines, and mobile APK roles skip insert when data already exists.
- Safe to re-run `npm run seed` after partial failures.

## Dependency rules

1. Permissions before users and role_permissions.
2. Users/roles before permission groups and demo staff.
3. Structures/departments before demo issues.
4. Issue categories and priorities before demo issues.
5. Mobile APK roles table (migration 02) before seeder 13.
