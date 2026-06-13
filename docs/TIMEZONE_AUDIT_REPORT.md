# Timezone Audit Report

**Date:** 2026-06-13  
**Scope:** Frontend, backend, database, API, scheduling, notifications, reporting, deployment.

## Executive summary

The system now uses **UTC as the canonical storage and API format**, with **org timezone (`APP_TIMEZONE`)** for calendar-day business rules and **browser local time** for schedule form input/display. Critical bugs where `datetime-local` values were sent to the API without UTC conversion and where server-local `Date` methods drove scheduling logic have been corrected.

---

## Issues discovered

| # | Area | Issue | Severity |
|---|------|-------|----------|
| 1 | Frontend | Schedule forms sent `datetime-local` strings (`2026-06-15T14:30`) without UTC conversion | **Critical** |
| 2 | Backend | `scheduleStatus.js` used `getFullYear`/`setHours` (server TZ dependent) | **Critical** |
| 3 | Backend | No server-side schedule overlap detection | **High** |
| 4 | Backend | Dashboard/issue stats used `new Date('YYYY-MM-DD')` (UTC midnight, wrong org day) | **High** |
| 5 | Backend | Cron absent-participant query embedded raw ISO in SQL literal | **Medium** |
| 6 | Backend | SLA escalation used `setHours` (DST/server TZ unsafe) | **Medium** |
| 7 | Backend | Check-in LATE logic ignored `late_after_minutes` | **Medium** |
| 8 | Notifications | Email/SMS used bare `toLocaleString()` (server TZ) | **Medium** |
| 9 | Deployment | No explicit `TZ=UTC` on containers | **Medium** |
| 10 | Sequelize | Missing explicit UTC timezone config | **Low** |

---

## Root causes

1. **Implicit timezone assumptions** — JavaScript `Date` local getters and `new Date(string)` behavior varied by environment.
2. **Missing API contract** — No rejection of timezone-less datetime strings; frontend and backend each interpreted inputs differently.
3. **Split responsibility** — Overlap validation existed only on the frontend calendar.
4. **No central utilities** — Date logic duplicated across services with inconsistent patterns.

---

## Changes implemented

### New modules

- `backend/utils/datetime.js` — UTC parse/format, org TZ calendar helpers, overlap, filter dates.
- `frontend/src/utils/datetime.ts` — Local ↔ UTC conversion, schedule payload normalization, display helpers.

### Backend files modified

| File | Change |
|------|--------|
| `utils/datetime.js` | **Created** — canonical datetime utilities |
| `utils/scheduleStatus.js` | Refactored to UTC + `APP_TIMEZONE` |
| `utils/issueEscalationEngine.js` | `addHoursUtc` for SLA |
| `utils/issueTicketNumber.js` | Ticket year from org timezone |
| `config/config.js` | Sequelize `timezone: '+00:00'`, `useUTC` |
| `models/index.js` | Same UTC Sequelize settings |
| `validators/event/eventScheduleValidator.js` | `Joi.date().iso()` |
| `controllers/event/eventScheduleController.js` | Overlap check, UTC query parse, 409 responses |
| `controllers/event/checkInLogController.js` | Filter date parsing |
| `services/dashboardService.js` | `parseFilterDateStart/End` |
| `services/issueEscalationService.js` | UTC SLA + filter dates |
| `services/issueNotificationService.js` | `formatDisplayInZone` |
| `services/broadcastService.js` | `formatDisplayInZone` for emails |
| `services/checkInService.js` | LATE threshold via `addMinutesUtc` |
| `services/cronService.js` | Parameterized absent-participant update |
| `package.json` | `npm test` script |

### Frontend files modified

| File | Change |
|------|--------|
| `utils/datetime.ts` | **Created** |
| `features/event-management/EventDetail.tsx` | `normalizeSchedulePayload` on submit |
| `features/event-management/ScheduleFormModal.tsx` | `utcIsoToDatetimeLocal`, `parseDatetimeLocal` validation |
| `features/event-management/scheduleCalendarUtils.ts` | Re-export overlap from datetime utils |

### Deployment / config

| File | Change |
|------|--------|
| `docker-compose.yml` | `TZ=UTC` on all services; `APP_TIMEZONE` on backend |
| `backend/Dockerfile` | `ENV TZ=UTC` |
| `frontend/Dockerfile` | `ENV TZ=UTC` |
| `.env.example` | Document `APP_TIMEZONE` |

### Tests

| File | Coverage |
|------|----------|
| `backend/tests/datetime.test.js` | UTC parse, org calendar day, overlap, arithmetic |
| `backend/tests/scheduleStatus.test.js` | Schedule window, status resolution |
| `backend/tests/scheduleIntegration.test.js` | Conflict detection, late check-in, cron transitions |

Run: `cd backend && npm test`

### Documentation

- `docs/TIMEZONE_STRATEGY.md` — Standard strategy (this repo).

---

## Database / migrations

**No schema migration required.**

Existing schedule columns (`start_date`, `end_date`, `check_in_start`, `check_in_end`) and audit timestamps use Sequelize `DATE` / PostgreSQL `timestamptz`, which store UTC instants correctly when the application sends UTC `Date` objects.

**Existing data:** Values previously stored from timezone-less strings may be offset by the server timezone at insert time. After deployment, new/edited schedules will be correct. If historical schedule times appear wrong, run a one-time data correction script comparing intended local times to stored UTC (contact ops before bulk update).

---

## Before vs after examples

### Schedule API submission

| | Before | After |
|---|--------|-------|
| User selects | 15 Jun 2026 14:30 (Addis) | Same |
| Sent to API | `"2026-06-15T14:30"` (ambiguous) | `"2026-06-15T11:30:00.000Z"` |
| Stored in DB | Interpreted as server-local or UTC depending on driver | UTC instant |
| Shown in edit form | Could drift by TZ offset | `"2026-06-15T14:30"` (browser local) |

### Dashboard filter `date_from=2026-06-15`

| | Before | After |
|---|--------|-------|
| Parsed as | `2026-06-15T00:00:00.000Z` (UTC midnight) | Org day start in Addis → `2026-06-14T21:00:00.000Z` |
| Effect | Missed events early on org calendar day | Full org calendar day included |

### SLA due calculation

| | Before | After |
|---|--------|-------|
| Code | `due.setHours(due.getHours() + hours)` | `addHoursUtc(reference, hours)` |
| Risk | Wrong during DST / non-UTC server | Correct UTC instant |

---

## Remaining risks

1. **Legacy schedule rows** — Created before the UTC fix may show times offset by `APP_TIMEZONE` (typically +3h for Addis). Run `npm run fix:schedule-times` (dry-run) then `npm run fix:schedule-times:apply` after review, or re-save schedules in the web UI.
2. **Frontend display consistency** — Some issue/SLA views still use inline `toLocaleString()`; they display in browser local time (acceptable for display) but are not centralized on `formatUtcForDisplay`.
3. **Mobile clients** — Audited 2026-06-12. Mobile reads/writes ISO UTC on the shared contract; see below.
4. **Seeders in `_archive`** — Still use `setHours`; archived only, not used in production migrations.
5. **Org vs user timezone** — Same-day schedule rule uses `APP_TIMEZONE`, not the user’s browser TZ. A user in another timezone sees correct local times but same-day validation follows org rules (intentional for this deployment).

---

## Mobile client audit (2026-06-12)

| Area | Finding | Status |
|------|---------|--------|
| API contract | `api-needed.md` documents ISO-8601 UTC for all timestamps | OK |
| Session reads | Backend `formatMobileSession.js` emits `startsAt`/`endsAt` via `.toISOString()` | OK |
| Session display | `src/utils/datetime.ts` + `sessionFormat.ts` parse UTC ISO, display in device local TZ | OK |
| Check-in writes | Mobile sends code/QR only; `markedAt`/`scannedAt` set server-side in UTC | OK |
| Schedule writes | Mobile app does not create/edit schedules (web only) | N/A |
| Attendance optimistic UI | Local `toISOString()` for optimistic row; replaced by server response | OK |
| `DateTimePickerField` | Unused; when wired, must call `toUtcIso()` before API submit | Note |

**Mobile module:** `Golden-Monday-Mobile-App/src/utils/datetime.ts` — mirrors web `datetime.ts` contract (`parseUtcIso`, `toUtcIso`, `formatUtcForDisplay`).

**Legacy data:** If mobile session times look wrong after deploy, run the backend correction script (same root cause as web pre-fix rows):

```bash
cd backend
npm run fix:schedule-times          # preview
npm run fix:schedule-times:apply    # after ops approval
```

---

## Verification steps

1. `cd backend && npm test` — all tests pass.
2. `cd frontend && npm run build` — TypeScript/build succeeds.
3. Create schedule at 14:30 local → verify API payload ends with `Z` and DB/API round-trip shows 14:30 in form.
4. Create overlapping schedule → expect HTTP 409 from backend.
5. Set dashboard filter to today → counts match org calendar day.
6. Deploy with `docker compose build --no-cache backend frontend && docker compose up -d`.
