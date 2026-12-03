# Database seeders

Shared helpers: `utils/seedHelpers.js` (used by archived demo seeders only).

## Active seeders (system-required data)

| # | Seeder | Purpose |
|---|--------|---------|
| 01 | `seed-permissions` | All application permissions |
| 02 | `seed-system-users` | Admin user, Super Admin & User roles; **grants all permissions to Super Admin** |
| 03 | `seed-attendance-permission-categories` | Default absence justification categories |
| 07 | `seed-issue-priorities` | Default complaint priority levels (LOW → EMERGENCY) |
| 08 | `seed-issue-categories` | Default complaint categories |
| 09 | `seed-default-issue-reporting-guidelines` | Default raise-complaint checklist |
| 11 | `seed-system-branding-defaults` | Landing page branding copy |
| 13 | `seed-mobile-apk-roles` | Static mobile APK roles: `admin`, `event_manager`, `agent` |
| 20261203000001 | `seed-home-hero-slides` | Default home page hero slideshow (5 slides, 3 shown). Media in `seeders/assets/home-hero/`, copied to `uploads/attachments/`. Runs only while `home_hero_slides` is empty |

Demo / sample data seeders (events, dashboard analytics, structure staff, department users, demo issues) are **archived** under `seeders/_archive/` and are not run by `npm run seed`.

## Sample data for the public Event page

`npm run seed:event-sample` adds one published sample event (MINTEX Expo 2026, 21–26 Dec 2026): 6 days, 4 venues, 6 programme categories, 18 sessions, 10 fictional speakers and 6 fictional exhibitors with booths, 10 open booths (A-05…A-10, T-03…T-06, with sizes and prices) that exhibitors can select on the Booths page (plus a hidden DRAFT registration form/card and 6 approved registrations `SAMPLE-EXH-01…06` that the exhibitors need). `npm run seed:event-sample:undo` removes exactly those rows (fixed ids in `scripts/seedEventSampleData.js`). Not part of `npm run seed`; do not run it on production.

## Commands

```bash
cd backend
npm run seed
npm run seed:undo
npm run db:fresh    # drop + create + migrate + seed

npx sequelize-cli db:seed --seed 20260602000001-seed-permissions.js
```

## Default credentials

- **Admin:** `admin@gmail.com` / `password` (change after first login in production)

## Idempotency

- Permissions use `ignoreDuplicates` or existence checks.
- Users, roles, categories, guidelines, and mobile APK roles skip insert when data already exists.
- Safe to re-run `npm run seed` after partial failures.

## Dependency rules

1. Permissions before users and role_permissions.
2. Issue categories and priorities before any complaint data (created via the app).
3. Mobile APK roles table (migration) before seeder 13.
