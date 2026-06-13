"use strict";

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");

const {
  parseUtcIso,
  toUtcIso,
  calendarDayKey,
  isSameCalendarDayInZone,
  dateOnlyToUtcRange,
  parseFilterDateStart,
  parseFilterDateEnd,
  schedulesOverlap,
  addHoursUtc,
  addMinutesUtc,
  formatDisplayInZone,
} = require("../utils/datetime");

const TZ = "Africa/Addis_Ababa";

describe("parseUtcIso", () => {
  it("accepts ISO UTC with Z suffix", () => {
    const d = parseUtcIso("2026-06-15T09:00:00.000Z");
    assert.ok(d);
    assert.equal(d.toISOString(), "2026-06-15T09:00:00.000Z");
  });

  it("accepts numeric offset", () => {
    const d = parseUtcIso("2026-06-15T12:00:00+03:00");
    assert.ok(d);
    assert.equal(d.toISOString(), "2026-06-15T09:00:00.000Z");
  });

  it("rejects timezone-less datetime-local strings", () => {
    assert.equal(parseUtcIso("2026-06-15T14:30"), null);
    assert.equal(parseUtcIso("2026-06-15T14:30:00"), null);
  });

  it("rejects date-only strings", () => {
    assert.equal(parseUtcIso("2026-06-15"), null);
  });
});

describe("calendar day in org timezone", () => {
  it("maps UTC instant to Addis calendar day", () => {
    // 2026-06-14 22:00 UTC = 2026-06-15 01:00 in Addis (UTC+3)
    const instant = new Date("2026-06-14T22:00:00.000Z");
    assert.equal(calendarDayKey(instant, TZ), "2026-06-15");
  });

  it("detects same calendar day in zone", () => {
    const a = new Date("2026-06-15T06:00:00.000Z");
    const b = new Date("2026-06-15T20:00:00.000Z");
    assert.equal(isSameCalendarDayInZone(a, b, TZ), true);
  });
});

describe("dateOnlyToUtcRange", () => {
  it("returns UTC bounds for org calendar day", () => {
    const range = dateOnlyToUtcRange("2026-06-15", TZ);
    assert.ok(range);
    assert.ok(range.start < range.end);
    assert.equal(calendarDayKey(range.start, TZ), "2026-06-15");
    assert.equal(calendarDayKey(range.end, TZ), "2026-06-15");
  });

  it("parseFilterDateStart/End wrap date-only filters", () => {
    const start = parseFilterDateStart("2026-06-15");
    const end = parseFilterDateEnd("2026-06-15");
    assert.ok(start);
    assert.ok(end);
    assert.equal(start.toISOString(), dateOnlyToUtcRange("2026-06-15", TZ).start.toISOString());
    assert.equal(end.toISOString(), dateOnlyToUtcRange("2026-06-15", TZ).end.toISOString());
  });
});

describe("schedulesOverlap", () => {
  it("detects overlapping intervals", () => {
    const aStart = new Date("2026-06-15T08:00:00.000Z");
    const aEnd = new Date("2026-06-15T10:00:00.000Z");
    const bStart = new Date("2026-06-15T09:00:00.000Z");
    const bEnd = new Date("2026-06-15T11:00:00.000Z");
    assert.equal(schedulesOverlap(aStart, aEnd, bStart, bEnd), true);
  });

  it("returns false for adjacent non-overlapping intervals", () => {
    const aStart = new Date("2026-06-15T08:00:00.000Z");
    const aEnd = new Date("2026-06-15T09:00:00.000Z");
    const bStart = new Date("2026-06-15T09:00:00.000Z");
    const bEnd = new Date("2026-06-15T10:00:00.000Z");
    assert.equal(schedulesOverlap(aStart, aEnd, bStart, bEnd), false);
  });
});

describe("UTC arithmetic", () => {
  it("addHoursUtc is timezone-independent", () => {
    const base = new Date("2026-06-15T09:00:00.000Z");
    const result = addHoursUtc(base, 3);
    assert.equal(result.toISOString(), "2026-06-15T12:00:00.000Z");
  });

  it("addMinutesUtc adds minutes in UTC", () => {
    const base = new Date("2026-06-15T09:00:00.000Z");
    const result = addMinutesUtc(base, 15);
    assert.equal(result.toISOString(), "2026-06-15T09:15:00.000Z");
  });
});

describe("toUtcIso / formatDisplayInZone", () => {
  it("round-trips through ISO string", () => {
    const d = new Date("2026-06-15T09:00:00.000Z");
    assert.equal(toUtcIso(d), "2026-06-15T09:00:00.000Z");
  });

  it("formats for display in org timezone", () => {
    const label = formatDisplayInZone("2026-06-15T09:00:00.000Z", TZ);
    assert.match(label, /2026/);
    assert.match(label, /12:00/);
  });
});
