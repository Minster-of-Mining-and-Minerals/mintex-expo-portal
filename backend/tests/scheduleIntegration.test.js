"use strict";

/**
 * Integration-style tests for schedule conflict detection and reminder timing.
 * Pure logic — no database required.
 */

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");

const { schedulesOverlap, addMinutesUtc } = require("../utils/datetime");
const { parseScheduleDate, resolveScheduleStatus } = require("../utils/scheduleStatus");

function assertNoOverlap(existing, candidateStart, candidateEnd) {
  for (const row of existing) {
    const start = parseScheduleDate(row.start_date);
    const end = parseScheduleDate(row.end_date);
    if (start && end && schedulesOverlap(candidateStart, candidateEnd, start, end)) {
      return row;
    }
  }
  return null;
}

describe("schedule conflict detection", () => {
  const existing = [
    {
      schedule_id: "a",
      start_date: "2026-06-15T08:00:00.000Z",
      end_date: "2026-06-15T10:00:00.000Z",
    },
  ];

  it("blocks overlapping create", () => {
    const start = parseScheduleDate("2026-06-15T09:00:00.000Z");
    const end = parseScheduleDate("2026-06-15T11:00:00.000Z");
    assert.ok(assertNoOverlap(existing, start, end));
  });

  it("allows non-overlapping create", () => {
    const start = parseScheduleDate("2026-06-15T10:00:00.000Z");
    const end = parseScheduleDate("2026-06-15T12:00:00.000Z");
    assert.equal(assertNoOverlap(existing, start, end), null);
  });

  it("allows edit of same slot when excluding self", () => {
    const start = parseScheduleDate("2026-06-15T08:30:00.000Z");
    const end = parseScheduleDate("2026-06-15T09:30:00.000Z");
    const others = existing.filter((s) => s.schedule_id !== "a");
    assert.equal(assertNoOverlap(others, start, end), null);
  });
});

describe("late check-in threshold", () => {
  it("marks LATE after start + late_after_minutes in UTC", () => {
    const start = parseScheduleDate("2026-06-15T08:00:00.000Z");
    const lateAfter = 15;
    const threshold = addMinutesUtc(start, lateAfter);

    const onTime = new Date("2026-06-15T08:10:00.000Z");
    const late = new Date("2026-06-15T08:20:00.000Z");

    assert.ok(onTime < threshold);
    assert.ok(late >= threshold);
  });
});

describe("cron status transitions use UTC instants", () => {
  it("transitions UPCOMING to ONGOING at UTC start", () => {
    const start = parseScheduleDate("2026-06-15T08:00:00.000Z");
    const end = parseScheduleDate("2026-06-15T10:00:00.000Z");
    const atStart = new Date("2026-06-15T08:00:00.000Z");
    assert.equal(resolveScheduleStatus(start, end, atStart), "ONGOING");
  });
});
