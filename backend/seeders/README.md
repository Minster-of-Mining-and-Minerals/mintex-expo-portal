# Database seeders

## Execution order

| Seeder | Purpose |
|--------|---------|
| `20260602000001-seed-permissions` | All application permissions (idempotent) |
| `20260602000002-seed-demo-users` | Admin user, Super Admin & User roles, full permission grant to Super Admin |
| `20260602000003-seed-attendance-permission-categories` | Absence justification categories |
| `20260602000004-seed-structure-staff-permission-groups` | Per-structure staff groups + demo staff users (needs structures) |
| `20260602000005-seed-demo-events` | Sample events/schedules/attendance per structure (optional demo) |
| `20260602000006-seed-dashboard-demo-data` | Large dashboard analytics dataset (optional) |

Legacy grant seeders (`grant-session-closure`, `grant-absence-permission`, etc.) are merged into permissions + structure-staff lists. See `seeders/_archive/`.

Shared helpers live in `utils/seedHelpers.js` (not in this folder — Sequelize CLI loads every `*.js` here as a seeder).

## Commands

```bash
cd backend
npm run seed                 # all seeders
npm run seed:undo            # undo all seeders

# Single seeder
npx sequelize-cli db:seed --seed 20260602000001-seed-permissions.js
```

## Default credentials

- **Admin:** `admin@gmail.com` / `password`
- **Structure staff:** `staff1.<structure_id>@structure-staff.demo.local` / `password`

## Idempotency

Seeders skip or upsert when data already exists. Safe to re-run after `npm run seed` failures.
