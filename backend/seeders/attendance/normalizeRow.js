"use strict";

const { v4: uuidv4 } = require("uuid");
const { EMAIL_REGEX, SEED_EMAIL_DOMAIN } = require("./constants");

function normalizeKey(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

function normalizeEmail(email) {
  return String(email || "")
    .trim()
    .toLowerCase()
    .replace(/,\s*(com|net|org|et|gov)$/i, ".$1")
    .replace(/,+$/g, "");
}

function normalizePhone(raw) {
  const trimmed = String(raw || "")
    .trim()
    .replace(/[\s-]/g, "");
  if (!trimmed) return null;

  if (/^251(9|7)\d{8}$/.test(trimmed)) return `+${trimmed}`;
  if (/^0(9|7)\d{8}$/.test(trimmed)) return `+251${trimmed.slice(1)}`;
  if (/^\+251(9|7)\d{8}$/.test(trimmed)) return trimmed;

  return trimmed;
}

function truncateFullName(name) {
  const value = String(name || "").trim();
  if (value.length <= 100) return value;
  return `${value.slice(0, 97)}…`;
}

function capitalizeStructureName(raw) {
  return String(raw || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
}

function generateSeedEmail() {
  const id = uuidv4().replace(/-/g, "").slice(0, 12);
  return `attendance.${id}@${SEED_EMAIL_DOMAIN}`;
}

function resolveGender(rawGender, defaultGender) {
  const value = String(rawGender || "")
    .trim()
    .toUpperCase();
  if (value === "MALE" || value === "FEMALE") return value;
  if (defaultGender === "MALE" || defaultGender === "FEMALE") return defaultGender;
  return value;
}

function isValidEmail(email) {
  if (!email || !EMAIL_REGEX.test(email)) return false;
  const [local, domain] = email.split("@");
  if (!local || !domain || local.endsWith(".") || local.startsWith(".")) return false;
  if (domain.includes("..") || !domain.includes(".")) return false;
  return true;
}

/**
 * @param {object} raw
 * @param {{ defaultGender?: 'MALE'|'FEMALE'|null }} options
 */
function normalizeAttendanceRow(raw, options = {}) {
  if (raw.error) return raw;

  return {
    line: raw.line,
    full_name: truncateFullName(raw.full_name),
    gender: resolveGender(raw.gender, options.defaultGender ?? null),
    phone: normalizePhone(raw.phone),
    email: normalizeEmail(raw.email),
    structure: String(raw.structure || "").trim(),
    structureLabel: capitalizeStructureName(raw.structure),
    sourceEmail: normalizeEmail(raw.email),
  };
}

module.exports = {
  normalizeKey,
  normalizeEmail,
  normalizePhone,
  truncateFullName,
  capitalizeStructureName,
  generateSeedEmail,
  resolveGender,
  isValidEmail,
  normalizeAttendanceRow,
};
