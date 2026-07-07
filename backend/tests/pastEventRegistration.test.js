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
