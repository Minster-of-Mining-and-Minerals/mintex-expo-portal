#!/usr/bin/env node
"use strict";

/**
 * One-time correction for schedules created before the UTC ISO fix.
 *
 * Problem: the web app sent timezone-less datetime-local strings
 * (e.g. 2026-06-15T14:30). On a UTC server those were stored as if 14:30 UTC,
 * when the user meant 14:30 in APP_TIMEZONE (Africa/Addis_Ababa = UTC+3).
 *
 * Fix: subtract the org timezone offset at each stored instant so wall-clock
 * times match what admins originally entered in the web UI.
 *
 * Usage:
 *   node scripts/fixLegacyScheduleTimes.js              # dry-run (default)
 *   node scripts/fixLegacyScheduleTimes.js --apply      # write changes
 *   node scripts/fixLegacyScheduleTimes.js --before 2026-06-13T00:00:00.000Z
 *
 * Review output before running with --apply. Re-save any schedule in the web UI
 * after deploy if you prefer manual correction over bulk shift.
 */

require("dotenv").config();
const { Sequelize } = require("sequelize");
const config = require("../config/config.js");

const APPLY = process.argv.includes("--apply");
const BEFORE_ARG = process.argv.find((a) => a.startsWith("--before="));
const BEFORE = BEFORE_ARG
  ? new Date(BEFORE_ARG.split("=")[1])
  : new Date("2026-06-13T00:00:00.000Z");

const APP_TIMEZONE = process.env.APP_TIMEZONE || "Africa/Addis_Ababa";
const FIELDS = ["start_date", "end_date", "check_in_start", "check_in_end"];

function zoneOffsetMs(instant, timeZone) {
  const utc = new Date(instant.toLocaleString("en-US", { timeZone: "UTC" }));
  const zoned = new Date(instant.toLocaleString("en-US", { timeZone }));
  return zoned.getTime() - utc.getTime();
}

function shiftToCorrectUtc(stored, timeZone) {
  if (!stored) return null;
  const date = stored instanceof Date ? stored : new Date(stored);
  if (Number.isNaN(date.getTime())) return null;
  const offsetMs = zoneOffsetMs(date, timeZone);
  return new Date(date.getTime() - offsetMs);
}

async function main() {
  if (Number.isNaN(BEFORE.getTime())) {
    console.error("Invalid --before date.");
    process.exit(1);
  }

  const env = process.env.NODE_ENV || "development";
  const dbConfig = config[env];
  const sequelize = new Sequelize(dbConfig);

  try {
    await sequelize.authenticate();
    console.log(`Mode: ${APPLY ? "APPLY" : "DRY-RUN"}`);
    console.log(`APP_TIMEZONE: ${APP_TIMEZONE}`);
    console.log(`Only schedules created before: ${BEFORE.toISOString()}\n`);

    const [rows] = await sequelize.query(
      `SELECT schedule_id, title, start_date, end_date, check_in_start, check_in_end, created_at
       FROM event_schedules
       WHERE created_at < :before
       ORDER BY created_at ASC`,
      { replacements: { before: BEFORE.toISOString() } },
    );

    if (!rows.length) {
      console.log("No legacy schedules found in range.");
      return;
    }

    let changed = 0;
    for (const row of rows) {
      const updates = {};
      const preview = { schedule_id: row.schedule_id, title: row.title };

      for (const field of FIELDS) {
        const current = row[field];
        if (!current) continue;
        const corrected = shiftToCorrectUtc(current, APP_TIMEZONE);
        if (!corrected) continue;
        const currentIso = new Date(current).toISOString();
        const correctedIso = corrected.toISOString();
        if (currentIso === correctedIso) continue;
        updates[field] = correctedIso;
        preview[field] = { from: currentIso, to: correctedIso };
      }

      if (Object.keys(updates).length === 0) continue;
      changed += 1;
      console.log(JSON.stringify(preview, null, 2));

      if (APPLY) {
        const setClause = Object.keys(updates)
          .map((f) => `${f} = :${f}`)
          .join(", ");
        await sequelize.query(
          `UPDATE event_schedules SET ${setClause}, updated_at = NOW() WHERE schedule_id = :id`,
          {
            replacements: { ...updates, id: row.schedule_id },
          },
        );
      }
    }

    console.log(
      `\n${changed} schedule(s) ${APPLY ? "updated" : "would be updated"}.`,
    );
    if (!APPLY && changed > 0) {
      console.log("Re-run with --apply after verifying samples above.");
    }
  } finally {
    await sequelize.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
