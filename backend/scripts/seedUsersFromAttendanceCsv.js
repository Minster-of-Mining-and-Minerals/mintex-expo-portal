"use strict";

/**
 * Import users from the attendance CSV and assign each to the matching structure.
 *
 * CSV columns: Full Name, Gender, Phone, Email, Structure
 *
 * Prerequisites:
 *   - Database migrated and system roles seeded (`npm run db:fresh` or seeders 01 + 02)
 *   - Structures referenced in the CSV must already exist (e.g. a structure named "LDAB")
 *
 * Usage:
 *   npm run seed:attendance-users              # dry-run (preview only)
 *   npm run seed:attendance-users:apply        # write to database
 *
 * Options:
 *   --apply              Persist changes (default is dry-run)
 *   --dry-run            Preview only
 *   --file=<path>        CSV path (default: scripts/cleaned_attendance (2).csv)
 *   --password=<value>   Default password for newly created users (default: password)
 *   --update-only        Update existing users only; skip rows where email is new
 *   --create-only        Create new users only; skip updates for existing emails
 *   --no-role            Do not assign the default "User" role
 */

require("dotenv").config();

const fs = require("fs");
const path = require("path");
const { v4: uuidv4 } = require("uuid");
const bcrypt = require("bcrypt");
const { Op } = require("sequelize");
const { sequelize, User, Structure, UserRoles, Role } = require("../models");

const USER_ROLE_ID = "00000000-0000-4000-8000-000000000003";
const ETHIOPIAN_PHONE_REGEX = /^(\+251|0)(9|7)\d{8}$/;
const DEFAULT_CSV = path.join(__dirname, "cleaned_attendance (2).csv");

/** CSV Structure column aliases → match keys used when indexing DB structures */
const STRUCTURE_LABEL_ALIASES = {
  ldab: ["ldab", "central", "centeral", "aalb", "aldab", "land development", "addis ababa land"],
  central: ["ldab", "central", "centeral"],
  centeral: ["ldab", "central", "centeral"],
};

function parseArgs() {
  const opts = {
    apply: false,
    dryRun: true,
    file: DEFAULT_CSV,
    password: process.env.SEED_USER_PASSWORD || "password",
    updateOnly: false,
    createOnly: false,
    assignRole: true,
  };

  for (const arg of process.argv.slice(2)) {
    if (arg === "--apply") {
      opts.apply = true;
      opts.dryRun = false;
    } else if (arg === "--dry-run") {
      opts.dryRun = true;
      opts.apply = false;
    } else if (arg.startsWith("--file=")) {
      opts.file = path.resolve(arg.slice("--file=".length));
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

function normalizeKey(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

function normalizeEmail(email) {
  return String(email || "").trim().toLowerCase();
}

function normalizePhone(raw) {
  const trimmed = String(raw || "")
    .trim()
    .replace(/[\s-]/g, "");
  if (!trimmed) return null;

  if (/^251(9|7)\d{8}$/.test(trimmed)) {
    return `+${trimmed}`;
  }
  if (/^0(9|7)\d{8}$/.test(trimmed)) {
    return `+251${trimmed.slice(1)}`;
  }
  if (/^\+251(9|7)\d{8}$/.test(trimmed)) {
    return trimmed;
  }

  return trimmed;
}

function truncateFullName(name) {
  const value = String(name || "").trim();
  if (value.length <= 100) return value;
  return `${value.slice(0, 97)}…`;
}

function parseCsv(content) {
  const lines = content.split(/\r?\n/).filter((line) => line.trim());
  if (!lines.length) return [];

  const header = lines[0].toLowerCase();
  const startIdx = header.includes("full name") ? 1 : 0;
  const rows = [];

  for (let i = startIdx; i < lines.length; i += 1) {
    const line = lines[i];
    const parts = line.split(",");
    if (parts.length < 5) {
      rows.push({ line: i + 1, error: "expected at least 5 columns", raw: line });
      continue;
    }

    const structure = parts.slice(4).join(",").trim();
    rows.push({
      line: i + 1,
      full_name: truncateFullName(parts[0]),
      gender: parts[1].trim().toUpperCase(),
      phone: normalizePhone(parts[2]),
      email: normalizeEmail(parts[3]),
      structure,
    });
  }

  return rows;
}

function buildStructureContext(structures) {
  const lookup = new Map();

  for (const structure of structures) {
    const { structure_id: id, name } = structure;
    const key = normalizeKey(name);
    lookup.set(key, id);

    const acronym = name
      .split(/\s+/)
      .filter(Boolean)
      .map((word) => word[0])
      .join("")
      .toLowerCase();
    if (acronym.length >= 2 && !lookup.has(acronym)) {
      lookup.set(acronym, id);
    }

    for (const [label, aliases] of Object.entries(STRUCTURE_LABEL_ALIASES)) {
      const matchesStructure = aliases.some(
        (alias) => key === alias || key.includes(alias) || alias.includes(key)
      );
      if (matchesStructure) {
        lookup.set(label, id);
        for (const alias of aliases) {
          if (!lookup.has(alias)) lookup.set(alias, id);
        }
      }
    }
  }

  return { lookup, structures };
}

function resolveStructure(ctx, label) {
  const key = normalizeKey(label);
  if (!key) return null;

  if (ctx.lookup.has(key)) {
    return { structure_id: ctx.lookup.get(key), matchedBy: key };
  }

  const aliases = STRUCTURE_LABEL_ALIASES[key] || [key];
  for (const alias of aliases) {
    if (ctx.lookup.has(alias)) {
      return { structure_id: ctx.lookup.get(alias), matchedBy: alias };
    }
  }

  for (const structure of ctx.structures) {
    const nameKey = normalizeKey(structure.name);
    if (nameKey === key || nameKey.includes(key) || key.includes(nameKey)) {
      return { structure_id: structure.structure_id, matchedBy: structure.name };
    }
  }

  return null;
}

function validateRow(row) {
  if (row.error) return row.error;
  if (!row.full_name || row.full_name.length < 3) return "full name too short";
  if (row.gender !== "MALE" && row.gender !== "FEMALE") return `invalid gender: ${row.gender}`;
  if (!row.email || !row.email.includes("@")) return "invalid email";
  if (!row.phone || !ETHIOPIAN_PHONE_REGEX.test(row.phone)) {
    return `invalid phone: ${row.phone || "(empty)"}`;
  }
  if (!row.structure) return "structure label is empty";
  return null;
}

async function ensureUserRole(userId, transaction) {
  const existing = await UserRoles.findOne({
    where: { user_id: userId, role_id: USER_ROLE_ID },
    transaction,
  });

  if (existing) {
    if (!existing.is_active) {
      await existing.update({ is_active: true, updated_at: new Date() }, { transaction });
      return "reactivated";
    }
    return "exists";
  }

  await UserRoles.create(
    {
      user_role_id: uuidv4(),
      user_id: userId,
      role_id: USER_ROLE_ID,
      assigned_by: null,
      assigned_at: new Date(),
      is_active: true,
      created_at: new Date(),
      updated_at: new Date(),
    },
    { transaction }
  );

  return "assigned";
}

async function phoneTakenByOther(phone, email, transaction) {
  if (!phone) return null;
  const other = await User.findOne({
    where: {
      phone_number: phone,
      email: { [Op.ne]: email },
    },
    attributes: ["user_id", "email"],
    transaction,
  });
  return other;
}

async function processRow(row, ctx, opts, passwordHash, stats) {
  const validationError = validateRow(row);
  if (validationError) {
    stats.skipped += 1;
    stats.errors.push({ line: row.line, email: row.email, reason: validationError });
    return;
  }

  const structureMatch = resolveStructure(ctx.structureCtx, row.structure);
  if (!structureMatch) {
    stats.skipped += 1;
    stats.errors.push({
      line: row.line,
      email: row.email,
      reason: `structure not found: "${row.structure}"`,
    });
    return;
  }

  const { structure_id: structureId, matchedBy } = structureMatch;

  if (opts.dryRun) {
    const existing = ctx.usersByEmail.get(row.email);
    if (existing) {
      if (opts.createOnly) {
        stats.skipped += 1;
        stats.errors.push({ line: row.line, email: row.email, reason: "user exists (--create-only)" });
        return;
      }
      stats.updated += 1;
      console.log(
        `[dry-run] UPDATE ${row.email} → structure "${matchedBy}" (${structureId})`
      );
    } else {
      if (opts.updateOnly) {
        stats.skipped += 1;
        stats.errors.push({ line: row.line, email: row.email, reason: "user missing (--update-only)" });
        return;
      }
      stats.created += 1;
      console.log(
        `[dry-run] CREATE ${row.email} (${row.full_name}) → structure "${matchedBy}"`
      );
    }
    return;
  }

  const transaction = await sequelize.transaction();
  try {
    let user = await User.findOne({
      where: { email: row.email },
      transaction,
    });

    if (user) {
      if (opts.createOnly) {
        await transaction.rollback();
        stats.skipped += 1;
        stats.errors.push({ line: row.line, email: row.email, reason: "user exists (--create-only)" });
        return;
      }

      const phoneConflict = await phoneTakenByOther(row.phone, row.email, transaction);
      const updates = {
        full_name: row.full_name,
        gender: row.gender,
        structure_id: structureId,
        updated_at: new Date(),
      };

      if (!phoneConflict) {
        updates.phone_number = row.phone;
      } else {
        stats.warnings.push({
          line: row.line,
          email: row.email,
          reason: `phone ${row.phone} already used by ${phoneConflict.email}; kept existing phone`,
        });
      }

      await user.update(updates, { transaction });

      if (opts.assignRole) {
        await ensureUserRole(user.user_id, transaction);
      }

      await transaction.commit();
      stats.updated += 1;
      return;
    }

    if (opts.updateOnly) {
      await transaction.rollback();
      stats.skipped += 1;
      stats.errors.push({ line: row.line, email: row.email, reason: "user missing (--update-only)" });
      return;
    }

    const phoneConflict = await phoneTakenByOther(row.phone, row.email, transaction);
    if (phoneConflict) {
      await transaction.rollback();
      stats.skipped += 1;
      stats.errors.push({
        line: row.line,
        email: row.email,
        reason: `phone ${row.phone} already used by ${phoneConflict.email}`,
      });
      return;
    }

    user = await User.create(
      {
        user_id: uuidv4(),
        full_name: row.full_name,
        gender: row.gender,
        email: row.email,
        password: passwordHash,
        phone_number: row.phone,
        is_first_logged_in: true,
        is_active: true,
        structure_id: structureId,
        department_id: null,
        created_at: new Date(),
        updated_at: new Date(),
      },
      { transaction }
    );

    if (opts.assignRole) {
      await ensureUserRole(user.user_id, transaction);
    }

    await transaction.commit();
    stats.created += 1;
  } catch (error) {
    await transaction.rollback();
    stats.skipped += 1;
    stats.errors.push({
      line: row.line,
      email: row.email,
      reason: error.message || String(error),
    });
  }
}

async function loadContext() {
  const structures = await Structure.findAll({
    attributes: ["structure_id", "name"],
    order: [["name", "ASC"]],
  });

  const users = await User.findAll({
    attributes: ["user_id", "email", "phone_number", "structure_id"],
  });

  const usersByEmail = new Map(users.map((user) => [normalizeEmail(user.email), user]));

  const userRole = await Role.findByPk(USER_ROLE_ID, { attributes: ["role_id", "name"] });

  return {
    structureCtx: buildStructureContext(structures),
    structures,
    usersByEmail,
    userRole,
  };
}

function dedupeRows(rows) {
  const seen = new Set();
  const unique = [];
  const duplicates = [];

  for (const row of rows) {
    if (row.error) {
      unique.push(row);
      continue;
    }
    if (seen.has(row.email)) {
      duplicates.push(row);
      continue;
    }
    seen.add(row.email);
    unique.push(row);
  }

  return { unique, duplicates };
}

async function main() {
  const opts = parseArgs();

  if (!fs.existsSync(opts.file)) {
    console.error(`CSV file not found: ${opts.file}`);
    process.exit(1);
  }

  const stats = {
    total: 0,
    created: 0,
    updated: 0,
    skipped: 0,
    duplicateRows: 0,
    errors: [],
    warnings: [],
  };

  try {
    await sequelize.authenticate();
    console.log(`Database connected. Mode: ${opts.dryRun ? "DRY-RUN" : "APPLY"}`);
    console.log(`CSV: ${opts.file}`);

    const ctx = await loadContext();

    if (!ctx.structures.length) {
      console.error("No structures found. Create structures in the admin UI before running this script.");
      process.exit(1);
    }

    if (opts.assignRole && !ctx.userRole) {
      console.error(
        `Default User role (${USER_ROLE_ID}) not found. Run system seeders first (npm run seed:admin).`
      );
      process.exit(1);
    }

    console.log(
      `Structures in DB (${ctx.structures.length}): ${ctx.structures.map((s) => s.name).join(", ")}`
    );

    const rawRows = parseCsv(fs.readFileSync(opts.file, "utf8"));
    const { unique, duplicates } = dedupeRows(rawRows);
    stats.total = unique.length;
    stats.duplicateRows = duplicates.length;

    if (duplicates.length) {
      console.warn(`Skipping ${duplicates.length} duplicate email row(s) in CSV.`);
    }

    const passwordHash = opts.dryRun ? null : await bcrypt.hash(opts.password, 10);

    for (const row of unique) {
      await processRow(row, ctx, opts, passwordHash, stats);
    }

    console.log("\n--- Attendance CSV seed summary ---");
    console.log(`Rows processed: ${stats.total}`);
    console.log(`Created: ${stats.created}`);
    console.log(`Updated: ${stats.updated}`);
    console.log(`Skipped: ${stats.skipped}`);
    if (stats.duplicateRows) console.log(`Duplicate CSV rows ignored: ${stats.duplicateRows}`);
    if (!opts.dryRun && stats.created > 0) {
      console.log(`Default password for new users: ${opts.password}`);
    }
    if (stats.warnings.length) {
      console.log(`\nWarnings (${stats.warnings.length}):`);
      for (const w of stats.warnings.slice(0, 20)) {
        console.log(`  line ${w.line} ${w.email}: ${w.reason}`);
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

    if (opts.dryRun) {
      console.log("\nNo changes written. Re-run with --apply to persist.");
    }

    process.exit(stats.errors.length && !opts.dryRun ? 1 : 0);
  } catch (error) {
    console.error("Attendance CSV seed failed:", error.message);
    console.error(error);
    process.exit(1);
  } finally {
    await sequelize.close();
  }
}

main();
