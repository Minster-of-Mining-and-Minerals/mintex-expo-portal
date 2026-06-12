"use strict";

const crypto = require("crypto");

/**
 * SMS-friendly alphabet — uppercase letters and digits without
 * ambiguous `0`, `O`, `1`, `I`.
 */
const ATTENDANCE_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const ATTENDANCE_CODE_LENGTH = 4;
const ATTENDANCE_CODE_PATTERN = /^[A-HJ-NP-Z2-9]{4}$/;

function generateAttendanceCode() {
  let code = "";
  for (let i = 0; i < ATTENDANCE_CODE_LENGTH; i++) {
    const idx = crypto.randomInt(0, ATTENDANCE_CODE_ALPHABET.length);
    code += ATTENDANCE_CODE_ALPHABET[idx];
  }
  return code;
}

async function generateUniqueAttendanceCode(EventParticipant, maxAttempts = 50) {
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const code = generateAttendanceCode();
    const existing = await EventParticipant.findOne({
      where: { attendance_code: code },
      attributes: ["participant_id"],
    });
    if (!existing) return code;
  }
  throw new Error("Could not generate a unique attendance code.");
}

function normalizeAttendanceCode(code) {
  return typeof code === "string" ? code.trim().toUpperCase() : "";
}

function isValidAttendanceCode(code) {
  return ATTENDANCE_CODE_PATTERN.test(normalizeAttendanceCode(code));
}

module.exports = {
  ATTENDANCE_CODE_ALPHABET,
  ATTENDANCE_CODE_LENGTH,
  ATTENDANCE_CODE_PATTERN,
  generateAttendanceCode,
  generateUniqueAttendanceCode,
  normalizeAttendanceCode,
  isValidAttendanceCode,
};
