"use strict";

/**
 * Import attendance CSV users (central + child structures).
 *
 * Usage:
 *   npm run seed:attendance-users                    # dry-run central
 *   npm run seed:attendance-users:central:apply
 *   npm run seed:attendance-users:sectors:apply
 *   npm run seed:attendance-users:all:apply
 *
 * Options:
 *   --apply / --dry-run
 *   --dataset=central|sectors|all
 *   --file=<path>           Override CSV for single-dataset runs
 *   --password=<value>
 *   --verbose
 *   --update-only / --create-only / --no-role
 */

require("dotenv").config();

const { sequelize } = require("../models");
const { resolveDatasetKeys } = require("../seeders/attendance/config/datasets");
const { runAttendanceUserSeed } = require("../seeders/attendance");

function parseArgs() {
  const opts = {
    apply: false,
    dryRun: true,
    dataset: "central",
    file: null,
    password: process.env.SEED_USER_PASSWORD || "password",
    updateOnly: false,
    createOnly: false,
    assignRole: true,
    verbose: false,
  };

  for (const arg of process.argv.slice(2)) {
    if (arg === "--apply") {
      opts.apply = true;
      opts.dryRun = false;
    } else if (arg === "--dry-run") {
      opts.dryRun = true;
      opts.apply = false;
    } else if (arg === "--verbose") {
      opts.verbose = true;
    } else if (arg.startsWith("--dataset=")) {
      opts.dataset = arg.slice("--dataset=".length).trim();
    } else if (arg.startsWith("--file=")) {
      opts.file = arg.slice("--file=".length).trim();
    } else if (arg.startsWith("--password=")) {
      opts.password = arg.slice("--password=".length);
    } else if (arg === "--update-only") {
      opts.updateOnly = true;
    } else if (arg === "--create-only") {
      opts.createOnly = true;
    } else if (arg === "--no-role") {
      opts.assignRole = false;
    }
  }

  if (opts.updateOnly && opts.createOnly) {
    throw new Error("Use only one of --update-only or --create-only.");
  }

  return opts;
}

async function main() {
  const opts = parseArgs();
  const datasetKeys = resolveDatasetKeys(opts.dataset);

  try {
    await sequelize.authenticate();
    console.log(`Database connected. Mode: ${opts.dryRun ? "DRY-RUN (no DB writes)" : "APPLY"}`);
    console.log(`Datasets: ${datasetKeys.join(", ")}`);

    if (opts.dryRun) {
      console.log("");
      console.log("================================================================");
      console.log("  DRY-RUN — nothing is saved.");
      console.log("  Apply: npm run seed:attendance-users:all:apply");
      console.log("================================================================");
    }

    const seedOptions = {
      datasetKeys,
      dryRun: opts.dryRun,
      password: opts.password,
      updateOnly: opts.updateOnly,
      createOnly: opts.createOnly,
      assignRole: opts.assignRole,
      verbose: opts.verbose,
    };

    if (datasetKeys.length === 1 && opts.file) {
      seedOptions.file = opts.file;
    }

    const results = await runAttendanceUserSeed(seedOptions);
    const totalErrors = results.reduce((n, r) => n + r.stats.errors.length, 0);
    process.exit(totalErrors && !opts.dryRun ? 1 : 0);
  } catch (error) {
    console.error("Attendance CSV seed failed:", error.message);
    console.error(error);
    process.exit(1);
  } finally {
    await sequelize.close();
  }
}

main();
