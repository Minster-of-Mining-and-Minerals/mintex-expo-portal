"use strict";

const crypto = require("crypto");
const { getZonedParts } = require("./datetime");

const TICKET_PREFIX = "ALDAB";
const TICKET_RANDOM_LENGTH = 6;
const TICKET_RANDOM_CHARSET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
const MAX_TICKET_GENERATION_ATTEMPTS = 12;

/** @type {RegExp} */
const TICKET_NUMBER_PATTERN = /^ALDAB-\d{4}-[A-Z0-9]{6}$/;

function randomTicketSuffix(length = TICKET_RANDOM_LENGTH) {
  let suffix = "";
  for (let i = 0; i < length; i++) {
    suffix += TICKET_RANDOM_CHARSET[crypto.randomInt(TICKET_RANDOM_CHARSET.length)];
  }
  return suffix;
}

/**
 * Build ticket number: ALDAB-YYYY-RANDOM6 (e.g. ALDAB-2026-A8F3K9).
 * @param {Date} [date]
 * @returns {string}
 */
function buildTicketNumber(date = new Date()) {
  const { year } = getZonedParts(date);
  return `${TICKET_PREFIX}-${year}-${randomTicketSuffix()}`;
}

function isValidTicketNumberFormat(value) {
  return TICKET_NUMBER_PATTERN.test(String(value || "").trim().toUpperCase());
}

/**
 * @param {object} options
 * @param {(ticketNumber: string) => Promise<boolean>} options.existsChecker - returns true if taken
 * @param {Set<string>} [options.reserved] - in-memory batch reservations
 * @param {Date} [options.date]
 * @returns {Promise<string>}
 */
async function generateUniqueTicketNumber({
  existsChecker,
  reserved = new Set(),
  date = new Date(),
}) {
  for (let attempt = 0; attempt < MAX_TICKET_GENERATION_ATTEMPTS; attempt++) {
    const ticketNumber = buildTicketNumber(date);
    if (reserved.has(ticketNumber)) continue;
    if (await existsChecker(ticketNumber)) continue;
    reserved.add(ticketNumber);
    return ticketNumber;
  }
  const err = new Error("Failed to generate a unique ticket number. Please try again.");
  err.status = 500;
  throw err;
}

module.exports = {
  TICKET_PREFIX,
  TICKET_NUMBER_PATTERN,
  MAX_TICKET_GENERATION_ATTEMPTS,
  buildTicketNumber,
  isValidTicketNumberFormat,
  generateUniqueTicketNumber,
};
