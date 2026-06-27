"use strict";

/**
 * Minimal RFC 4180-style CSV parser for a single line.
 * @param {string} line
 * @returns {string[]}
 */
function parseCsvFields(line) {
  const fields = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    const next = line[i + 1];

    if (char === '"') {
      if (inQuotes && next === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }

    if (char === "," && !inQuotes) {
      fields.push(current);
      current = "";
      continue;
    }

    current += char;
  }

  fields.push(current);
  return fields.map((f) => f.trim());
}

/**
 * @param {string} content
 * @returns {Array<Record<string, string> & { line: number }>}
 */
function parseAttendanceCsv(content) {
  const lines = content.split(/\r?\n/).filter((line) => line.trim());
  if (!lines.length) return [];

  const header = parseCsvFields(lines[0]).map((h) => h.toLowerCase());
  const startIdx = header.includes("full name") ? 1 : 0;
  const rows = [];

  for (let i = startIdx; i < lines.length; i += 1) {
    const fields = parseCsvFields(lines[i]);
    if (fields.length < 5) {
      rows.push({
        line: i + 1,
        error: "expected at least 5 columns",
        raw: lines[i],
      });
      continue;
    }

    rows.push({
      line: i + 1,
      full_name: fields[0],
      gender: fields[1],
      phone: fields[2],
      email: fields[3],
      structure: fields.slice(4).join(", ").trim(),
    });
  }

  return rows;
}

module.exports = {
  parseCsvFields,
  parseAttendanceCsv,
};
