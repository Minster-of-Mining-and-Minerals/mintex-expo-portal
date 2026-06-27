"use strict";

const fs = require("fs");
const bcrypt = require("bcrypt");
const { Op } = require("sequelize");
const { sequelize, User, Structure, Role } = require("../../models");
const { USER_ROLE_ID } = require("./constants");
const { getDataset } = require("./config/datasets");
const { parseAttendanceCsv } = require("./parseAttendanceCsv");
const { normalizeAttendanceRow, normalizeEmail } = require("./normalizeRow");
const {
  buildStructureContext,
  resolveStructure,
  findCentralStructure,
} = require("./resolveStructure");
const { ensureChildStructuresForRows } = require("./ensureStructures");
const {
  prepareAttendanceRows,
  collectEmailsFromCsvContent,
} = require("./prepareRows");
const { upsertAttendanceUser } = require("./upsertUser");

function emptyStats() {
  return {
    total: 0,
    created: 0,
    updated: 0,
    skipped: 0,
    structuresCreated: 0,
    duplicateEmailsReassigned: 0,
    invalidEmailsReassigned: 0,
    centralEmailSkipped: 0,
    errors: [],
    warnings: [],
  };
}

async function loadContext() {
  const structures = await Structure.findAll({
    attributes: ["structure_id", "name", "parent_id", "level"],
    order: [["name", "ASC"]],
  });

  const users = await User.findAll({
    attributes: ["user_id", "email", "phone_number", "structure_id"],
  });

  const usersByEmail = new Map(
    users.map((user) => [normalizeEmail(user.email), user])
  );

  const userRole = await Role.findByPk(USER_ROLE_ID, {
    attributes: ["role_id", "name"],
  });

  const structureCtx = buildStructureContext(structures.map((s) => s.toJSON()));
  const centralStructure = findCentralStructure(
    structures.map((s) => s.toJSON()),
    structureCtx
  );

  return {
    structures: structures.map((s) => s.toJSON()),
    structureCtx,
    centralStructure,
    usersByEmail,
    userRole,
  };
}

async function verifyImport(csvEmails, structureIds) {
  const matchedByEmail = await User.count({
    where: { email: { [Op.in]: csvEmails } },
  });

  const onTargetStructures =
    structureIds.length > 0
      ? await User.count({
          where: { structure_id: { [Op.in]: structureIds } },
        })
      : 0;

  const totalUsers = await User.count();
  return { matchedByEmail, onTargetStructures, totalUsers };
}

function printDatasetSummary(dataset, stats, dryRun) {
  console.log(`\n--- ${dataset.label} ---`);
  console.log(`Rows processed: ${stats.total}`);
  if (dryRun) {
    console.log(`Would create: ${stats.created}`);
    console.log(`Would update: ${stats.updated}`);
  } else {
    console.log(`Created: ${stats.created}`);
    console.log(`Updated: ${stats.updated}`);
  }
  console.log(`Skipped: ${stats.skipped}`);
  if (stats.structuresCreated) {
    console.log(`Structures created: ${stats.structuresCreated}`);
  }
  if (stats.duplicateEmailsReassigned) {
    console.log(`Duplicate emails reassigned: ${stats.duplicateEmailsReassigned}`);
  }
  if (stats.invalidEmailsReassigned) {
    console.log(`Invalid emails reassigned: ${stats.invalidEmailsReassigned}`);
  }
  if (stats.centralEmailSkipped) {
    console.log(`Skipped (central email wins): ${stats.centralEmailSkipped}`);
  }
}

function printIssues(stats, dryRun) {
  if (stats.warnings.length) {
    console.log(`\nWarnings (${stats.warnings.length}):`);
    for (const w of stats.warnings.slice(0, 20)) {
      const prefix = w.line ? `line ${w.line} ${w.email || ""}: ` : "";
      console.log(`  ${prefix}${w.reason}`);
    }
    if (stats.warnings.length > 20) {
      console.log(`  … and ${stats.warnings.length - 20} more`);
    }
  }

  if (stats.errors.length) {
    console.log(`\nIssues (${stats.errors.length}):`);
    for (const e of stats.errors.slice(0, 30)) {
      console.log(`  line ${e.line} ${e.email || "—"}: ${e.reason}`);
    }
    if (stats.errors.length > 30) {
      console.log(`  … and ${stats.errors.length - 30} more`);
    }
  }

  if (dryRun) {
    console.log("\n*** No changes were written to the database. ***");
  }
}

/**
 * @param {string} datasetKey
 * @param {object} opts
 * @param {Set<string>} [opts.centralReservedEmails]
 * @param {object} [opts.sharedContext]
 */
async function runAttendanceDatasetSeed(datasetKey, opts, shared = {}) {
  const dataset = getDataset(datasetKey);
  const filePath = opts.file || dataset.file;

  if (!fs.existsSync(filePath)) {
    throw new Error(`CSV file not found: ${filePath}`);
  }

  const stats = emptyStats();
  const ctx =
    shared.context ||
    (await loadContext());

  if (!ctx.structures.length) {
    throw new Error("No structures found. Create Central/LDAB first.");
  }

  if (opts.assignRole && !ctx.userRole) {
    throw new Error(
      `Default User role (${USER_ROLE_ID}) not found. Run npm run seed:admin first.`
    );
  }

  if (dataset.autoCreateChildStructures && !ctx.centralStructure) {
    throw new Error(
      "Central parent structure not found. Create LDAB/Central before seeding sectors."
    );
  }

  console.log(`\nDataset: ${dataset.label}`);
  console.log(`CSV: ${filePath}`);

  const content = fs.readFileSync(filePath, "utf8");
  const rawRows = parseAttendanceCsv(content);
  const reservedEmails = new Set([
    ...(shared.centralReservedEmails || []),
    ...(dataset.respectCentralEmailWins
      ? collectEmailsFromCsvContent(
          fs.readFileSync(getDataset("central").file, "utf8")
        )
      : []),
  ]);

  const { rows: preparedRaw, stats: prepareStats } = prepareAttendanceRows(
    rawRows,
    {
      defaultGender: dataset.defaultGender,
      reservedEmails,
      respectCentralEmailWins: dataset.respectCentralEmailWins,
    }
  );

  Object.assign(stats, {
    duplicateEmailsReassigned: prepareStats.duplicateEmailsReassigned,
    invalidEmailsReassigned: prepareStats.invalidEmailsReassigned,
    centralEmailSkipped: prepareStats.centralEmailSkipped,
  });

  const normalizedRows = preparedRaw.map((row) =>
    row.error || row.skipped
      ? row
      : normalizeAttendanceRow(row, { defaultGender: dataset.defaultGender })
  );

  let structures = ctx.structures;
  structures = await ensureChildStructuresForRows({
    dataset,
    structures,
    centralStructure: ctx.centralStructure,
    rows: normalizedRows,
    dryRun: opts.dryRun,
    stats,
  });
  ctx.structures = structures;

  const structureCtx = buildStructureContext(structures);
  const passwordHash = opts.dryRun ? null : await bcrypt.hash(opts.password, 10);
  const csvEmails = [];
  const resolvedStructureIds = new Set();

  stats.total = normalizedRows.filter((r) => !r.skipped).length;

  for (const row of normalizedRows) {
    if (row.skipped) {
      stats.skipped += 1;
      if (opts.verbose) {
        console.log(
          `[dry-run] SKIP line ${row.line} ${row.sourceEmail || row.email}: ${row.skipReason}`
        );
      }
      continue;
    }

    if (row.error) {
      stats.skipped += 1;
      stats.errors.push({
        line: row.line,
        email: row.email,
        reason: row.error,
      });
      continue;
    }

    const structureMatch = resolveStructure(structureCtx, row.structure);
    if (!structureMatch) {
      stats.skipped += 1;
      stats.errors.push({
        line: row.line,
        email: row.email,
        reason: `structure not found: "${row.structureLabel || row.structure}"`,
      });
      continue;
    }

    resolvedStructureIds.add(structureMatch.structure_id);
    csvEmails.push(row.email);

    await upsertAttendanceUser({
      row,
      structureId: structureMatch.structure_id,
      matchedBy: structureMatch.matchedBy,
      usersByEmail: ctx.usersByEmail,
      opts: { ...opts, sequelize },
      passwordHash,
      stats,
    });
  }

  printDatasetSummary(dataset, stats, opts.dryRun);

  let verification = null;
  if (!opts.dryRun) {
    verification = await verifyImport(csvEmails, [...resolvedStructureIds]);
    console.log("\n--- Database verification ---");
    console.log(`Total users in DB: ${verification.totalUsers}`);
    console.log(`CSV emails found in DB: ${verification.matchedByEmail}/${csvEmails.length}`);
    console.log(`Users on target structure(s): ${verification.onTargetStructures}`);
  }

  printIssues(stats, opts.dryRun);

  if (datasetKey === "central") {
    if (!shared.centralReservedEmails) {
      shared.centralReservedEmails = new Set();
    }
    for (const email of collectEmailsFromCsvContent(content)) {
      shared.centralReservedEmails.add(email);
    }
  }

  shared.context = ctx;

  return { stats, verification, context: ctx };
}

/**
 * @param {object} options
 * @param {string[]} options.datasetKeys
 */
async function runAttendanceUserSeed(options) {
  const shared = { centralReservedEmails: new Set() };
  const results = [];

  for (const key of options.datasetKeys) {
    const result = await runAttendanceDatasetSeed(key, options, shared);
    results.push({ key, ...result });
  }

  return results;
}

module.exports = {
  runAttendanceUserSeed,
  runAttendanceDatasetSeed,
  loadContext,
  collectEmailsFromCsvContent,
};
