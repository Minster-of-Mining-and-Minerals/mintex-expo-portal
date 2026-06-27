"use strict";

const {
  generateSeedEmail,
  isValidEmail,
  normalizeEmail,
} = require("./normalizeRow");
const { parseAttendanceCsv } = require("./parseAttendanceCsv");

/**
 * @param {Array<object>} rawRows
 * @param {object} options
 * @param {'MALE'|'FEMALE'|null} [options.defaultGender]
 * @param {Set<string>} [options.reservedEmails]
 * @param {boolean} [options.respectCentralEmailWins]
 */
function prepareAttendanceRows(rawRows, options = {}) {
  const {
    defaultGender = null,
    reservedEmails = new Set(),
    respectCentralEmailWins = false,
  } = options;

  const seenEmails = new Set();
  const prepared = [];
  const stats = {
    duplicateEmailsReassigned: 0,
    invalidEmailsReassigned: 0,
    centralEmailSkipped: 0,
  };

  for (const raw of rawRows) {
    if (raw.error) {
      prepared.push(raw);
      continue;
    }

    const row = { ...raw };
    if (!row.gender && defaultGender) row.gender = defaultGender;

    let email = normalizeEmail(row.email);

    if (!isValidEmail(email)) {
      email = generateSeedEmail();
      stats.invalidEmailsReassigned += 1;
      row.emailReassigned = true;
      row.emailReassignReason = "invalid email in CSV";
    }

    if (seenEmails.has(email)) {
      email = generateSeedEmail();
      stats.duplicateEmailsReassigned += 1;
      row.emailReassigned = true;
      row.emailReassignReason = "duplicate email in CSV";
    }

    if (
      respectCentralEmailWins &&
      reservedEmails.has(email)
    ) {
      stats.centralEmailSkipped += 1;
      prepared.push({
        ...row,
        skipped: true,
        skipReason: "central email wins — skipped",
        email,
      });
      continue;
    }

    seenEmails.add(email);
    row.email = email;
    prepared.push(row);
  }

  return { rows: prepared, stats };
}

function collectEmailsFromCsvContent(content) {
  const rawRows = parseAttendanceCsv(content);
  const emails = new Set();
  for (const row of rawRows) {
    if (row.error) continue;
    const email = normalizeEmail(row.email);
    if (isValidEmail(email)) emails.add(email);
  }
  return emails;
}

module.exports = {
  prepareAttendanceRows,
  collectEmailsFromCsvContent,
};
