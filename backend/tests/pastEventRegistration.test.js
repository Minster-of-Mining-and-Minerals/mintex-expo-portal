"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const {
  isMondayDateString,
  zonedLocalDateTimeToUtc,
  calendarDayKey,
} = require("../utils/datetime");

test("isMondayDateString accepts Mondays", () => {
  assert.equal(isMondayDateString("2026-07-06"), true);
  assert.equal(isMondayDateString("2026-07-07"), false);
});

test("zonedLocalDateTimeToUtc builds instants for org timezone", () => {
  const start = zonedLocalDateTimeToUtc("2026-07-06", "09:00");
  const end = zonedLocalDateTimeToUtc("2026-07-06", "11:00");
  assert.ok(start instanceof Date);
  assert.ok(end instanceof Date);
  assert.ok(end > start);
  assert.equal(calendarDayKey(start), calendarDayKey(end));
});

test("validatePastRegistrationFields rejects non-Monday dates", () => {
  const { validatePastRegistrationFields } = require("../services/pastEventRegistrationService");

  assert.throws(
    () =>
      validatePastRegistrationFields({
        event_id: "00000000-0000-4000-8000-000000000001",
        topic: "Topic",
        presenter: "Presenter",
        session_date: "2026-07-07",
        start_time: "09:00",
        end_time: "11:00",
        submitter_name: "Tester",
      }),
    /Monday/
  );
});

test("validatePastRegistrationFields rejects future end time", () => {
  const { validatePastRegistrationFields } = require("../services/pastEventRegistrationService");

  const futureMonday = new Date();
  futureMonday.setFullYear(futureMonday.getFullYear() + 1);
  while (futureMonday.getDay() !== 1) {
    futureMonday.setDate(futureMonday.getDate() + 1);
  }
  const pad = (value) => String(value).padStart(2, "0");
  const sessionDate = `${futureMonday.getFullYear()}-${pad(futureMonday.getMonth() + 1)}-${pad(futureMonday.getDate())}`;

  assert.throws(
    () =>
      validatePastRegistrationFields({
        event_id: "00000000-0000-4000-8000-000000000001",
        topic: "Topic",
        presenter: "Presenter",
        session_date: sessionDate,
        start_time: "09:00",
        end_time: "11:00",
        submitter_name: "Tester",
      }),
    /past sessions/
  );
});

test("assertPortalSessionTimeWindow enforces Ethiopian morning window", () => {
  const { assertPortalSessionTimeWindow } = require("../utils/portalSessionTime");

  assert.doesNotThrow(() => assertPortalSessionTimeWindow("09:00", "10:30"));
  assert.throws(
    () => assertPortalSessionTimeWindow("07:00", "08:30"),
    /07:30/
  );
  assert.throws(
    () => assertPortalSessionTimeWindow("14:00", "15:30"),
    /15:00/
  );
});
