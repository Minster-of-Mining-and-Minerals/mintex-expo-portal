# Timezone Strategy

This document defines the single standard for date and time handling across the Land Authority Golden Monday Event Management System.

## Principles

1. **UTC is canonical** — All stored timestamps and API payloads represent absolute instants in UTC (ISO-8601 with `Z` or numeric offset).
2. **Org timezone for calendar days** — Business rules that depend on “same day”, dashboard date filters, and notification display use `APP_TIMEZONE` (default `Africa/Addis_Ababa`).
3. **Browser local for user input/display** — Schedule forms use `datetime-local` in the user’s browser timezone; values are converted to UTC before API submission and converted back for display.
4. **Environment independence** — Server, container, and database timezones must not affect correctness. Containers run with `TZ=UTC`.

## Layers

| Layer | Rule |
|-------|------|
| Database | PostgreSQL `TIMESTAMP WITH TIME ZONE` / Sequelize `DATE` columns store UTC instants. Sequelize `timezone: '+00:00'` and `dialectOptions.useUTC: true`. |
| API request | Datetime fields must be ISO-8601 UTC. Timezone-less strings (`2026-06-15T14:30`) are rejected by validators and `parseUtcIso`. Date-only filters (`YYYY-MM-DD`) are interpreted as org calendar days. |
| API response | Sequelize serializes dates as ISO UTC strings. |
| Backend logic | Use `backend/utils/datetime.js` and `backend/utils/scheduleStatus.js`. Never use `setHours`, `getFullYear`, etc. for business rules. |
| Frontend forms | Use `frontend/src/utils/datetime.ts`: `datetimeLocalToUtcIso` on submit, `utcIsoToDatetimeLocal` when loading edit forms. |
| Frontend display | Use `formatUtcForDisplay` or `date-fns` `format(new Date(iso), …)` — both interpret UTC ISO in browser local time. |
| Cron / reminders | Compare `new Date()` (UTC internally) against UTC schedule instants. |

## Environment variables

```env
# Container/process timezone (always UTC in production)
TZ=UTC

# Org calendar-day timezone (IANA name)
APP_TIMEZONE=Africa/Addis_Ababa
```

## Module reference

### Backend — `backend/utils/datetime.js`

- `parseUtcIso(value)` — Parse API datetimes; reject timezone-less strings.
- `toUtcIso(date)` — Serialize to ISO UTC.
- `parseFilterDateStart/End(value)` — Dashboard/report date filters.
- `dateOnlyToUtcRange(dateStr)` — Org-day inclusive UTC range.
- `isSameCalendarDayInZone(a, b)` — Same-day check in `APP_TIMEZONE`.
- `schedulesOverlap(aStart, aEnd, bStart, bEnd)` — Conflict detection.
- `addHoursUtc` / `addMinutesUtc` — SLA and late check-in math.
- `formatDisplayInZone(value)` — Email/SMS notification formatting.

### Backend — `backend/utils/scheduleStatus.js`

- `parseScheduleDate` — Wrapper over `parseUtcIso`.
- `isValidScheduleWindow` — Same org calendar day, max 24h.
- `resolveScheduleStatus` — UPCOMING / ONGOING / COMPLETED from UTC instants.

### Frontend — `frontend/src/utils/datetime.ts`

- `datetimeLocalToUtcIso` — Form submit.
- `utcIsoToDatetimeLocal` — Edit form load.
- `normalizeSchedulePayload` — Schedule create/update body.
- `dateOnlyToUtcStart/End` — Optional client-side filter conversion (dashboard sends date-only; backend handles org TZ).
- `formatUtcForDisplay` — UI labels.

### Mobile — `Golden-Monday-Mobile-App/src/utils/datetime.ts`

- `parseUtcIso` / `isUtcIsoString` — Validate API timestamps (reject timezone-less strings).
- `toUtcIso` — Serialize `Date` for any future write endpoints.
- `formatUtcForDisplay` / `formatMarkedAt` — Device-local display of UTC instants.
- `sessionFormat.ts` / `session.ts` — Session status and lock rules use `parseUtcIso`.

Mobile does not create schedules; check-in timestamps are server-authoritative. Never send timezone-less datetimes to the API.

## Data flow (schedule create)

```
User selects 2026-06-15 14:30 in datetime-local (browser local)
  → parseDatetimeLocal / datetimeLocalToUtcIso
  → API: "2026-06-15T11:30:00.000Z" (if user is UTC+3)
  → parseScheduleDate → Date UTC instant
  → Sequelize → PostgreSQL timestamptz (UTC)
  → API read → ISO UTC JSON
  → utcIsoToDatetimeLocal → "2026-06-15T14:30" in form
  → format(new Date(iso)) → "Jun 15, 2026, 2:30 PM" in browser locale
```

## Deployment checklist

- [ ] `TZ=UTC` on backend, frontend, and db containers (`docker-compose.yml`, Dockerfiles).
- [ ] `APP_TIMEZONE` set for the deployment region.
- [ ] Sequelize config uses `timezone: '+00:00'`.
- [ ] No host-level timezone assumptions in code.

## Testing

```bash
cd backend && npm test
```

Tests cover UTC parsing, org calendar-day boundaries, overlap detection, schedule status transitions, and late check-in thresholds.
