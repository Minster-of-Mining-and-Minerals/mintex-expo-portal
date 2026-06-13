"use strict";

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");

const {
  parseScheduleDate,
  isValidScheduleWindow,
  resolveScheduleStatus,
  isSameCalendarDay,
} = require("../utils/scheduleStatus");

describe("parseScheduleDate", () => {
  it("parses UTC ISO from API", () => {
    const d = parseScheduleDate("2026-06-15T06:00:00.000Z");
    assert.ok(d);
    assert.equal(d.toISOString(), "2026-06-15T06:00:00.000Z");
  });

  it("rejects timezone-less input", () => {
    assert.equal(parseScheduleDate("2026-06-15T14:30"), null);
  });
});

describe("isValidScheduleWindow", () => {
  it("accepts same-day session within 24h in org timezone", () => {
    const start = parseScheduleDate("2026-06-15T06:00:00.000Z");
    const end = parseScheduleDate("2026-06-15T14:00:00.000Z");
    assert.equal(isSameCalendarDay(start, end), true);
    assert.equal(isValidScheduleWindow(start, end), true);
  });

  it("rejects sessions spanning org calendar days", () => {
    const start = parseScheduleDate("2026-06-15T20:00:00.000Z");
    const end = parseScheduleDate("2026-06-16T02:00:00.000Z");
    assert.equal(isValidScheduleWindow(start, end), false);
  });
});

describe("resolveScheduleStatus", () => {
  const start = parseScheduleDate("2026-06-15T08:00:00.000Z");
  const end = parseScheduleDate("2026-06-15T10:00:00.000Z");

  it("returns UPCOMING before start", () => {
    const now = new Date("2026-06-15T07:00:00.000Z");
    assert.equal(resolveScheduleStatus(start, end, now), "UPCOMING");
  });

  it("returns ONGOING during session", () => {
    const now = new Date("2026-06-15T09:00:00.000Z");
    assert.equal(resolveScheduleStatus(start, end, now), "ONGOING");
  });

  it("returns COMPLETED after end", () => {
    const now = new Date("2026-06-15T11:00:00.000Z");
    assert.equal(resolveScheduleStatus(start, end, now), "COMPLETED");
  });
});
