"use strict";

/**
 * Integration-style tests for schedule conflict detection and reminder timing.
 * Pure logic — no database required.
 */

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");

const { schedulesOverlap, addMinutesUtc } = require("../utils/datetime");
const { parseScheduleDate, resolveScheduleStatus } = require("../utils/scheduleStatus");
const {
  resolveAttendanceStatus,
  assertCheckInWindow,
  CheckInError,
} = require("../services/checkInService");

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

describe("attendance status during check-in window", () => {
  const schedule = {
    status: "ONGOING",
    start_date: "2026-06-15T08:00:00.000Z",
    end_date: "2026-06-15T10:00:00.000Z",
    check_in_start: "2026-06-15T07:45:00.000Z",
    check_in_end: "2026-06-15T09:00:00.000Z",
  };

  it("marks PRESENT between check_in_start and check_in_end", () => {
    const scanAt = new Date("2026-06-15T08:30:00.000Z");
    const { checkInEnd } = assertCheckInWindow(schedule, scanAt);
    assert.equal(resolveAttendanceStatus(schedule, scanAt, checkInEnd), "PRESENT");
  });

  it("marks PRESENT at check_in_end boundary", () => {
    const scanAt = parseScheduleDate(schedule.check_in_end);
    const { checkInEnd } = assertCheckInWindow(schedule, scanAt);
    assert.equal(resolveAttendanceStatus(schedule, scanAt, checkInEnd), "PRESENT");
  });

  it("rejects scan after check_in_end", () => {
    const checkInEnd = parseScheduleDate(schedule.check_in_end);
    const scanAt = addMinutesUtc(checkInEnd, 1);
    assert.throws(
      () => assertCheckInWindow(schedule, scanAt),
      (err) => err instanceof CheckInError && err.code === "check_in_ended"
    );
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
