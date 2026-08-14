"use strict";

const crypto = require("crypto");

/** Four-digit numeric attendance codes (0–9). */
const ATTENDANCE_CODE_ALPHABET = "0123456789";
const ATTENDANCE_CODE_LENGTH = 4;
const ATTENDANCE_CODE_PATTERN = /^\d{4}$/;

function generateAttendanceCode() {
  let code = "";
  for (let i = 0; i < ATTENDANCE_CODE_LENGTH; i++) {
    const randomIndex = crypto.randomInt(0, ATTENDANCE_CODE_ALPHABET.length);
    code += ATTENDANCE_CODE_ALPHABET[randomIndex];
  }
  return code;
}

/**
 * Generates a unique attendance code for a participant in a specific session.
 */
async function generateUniqueAttendanceCode(EventParticipant, scheduleId) {
  if (!scheduleId) {
    throw new Error("scheduleId is required to generate a session-scoped attendance code.");
  }

  // Fetch all existing codes for this session
  const existingParticipants = await EventParticipant.findAll({
    where: { schedule_id: scheduleId },
    attributes: ["attendance_code"],
    raw: true,
  });

  const usedCodes = new Set(existingParticipants.map((p) => p.attendance_code));

  if (usedCodes.size >= 10000) {
    throw new Error(
      "No available 4-digit attendance codes remain for this session.\nMaximum capacity: 10,000 participants."
    );
  }

  // If the session is very full, randomly pick from the available remaining codes
  // to prevent a long while-loop.
  if (usedCodes.size > 9000) {
    const available = [];
    for (let i = 0; i < 10000; i++) {
      const code = i.toString().padStart(4, "0");
      if (!usedCodes.has(code)) {
        available.push(code);
      }
    }
    const idx = crypto.randomInt(0, available.length);
    return available[idx];
  }

  // Otherwise, just pick randomly until we hit an unused one
  while (true) {
    const code = generateAttendanceCode();
    if (!usedCodes.has(code)) {
      return code;
    }
  }
}

function normalizeAttendanceCode(code) {
  if (!code) return "";
  return String(code).trim();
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
