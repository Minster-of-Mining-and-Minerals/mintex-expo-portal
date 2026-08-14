"use strict";

const MAX_GSM_LENGTH = 1600;
const MAX_UNICODE_LENGTH = 670;

/**
 * Normalize Ethiopian phone numbers for the SMS gateway.
 * Supports: 0912345678, +251912345678, 251912345678
 * @returns {string} digits without + (e.g. 251912345678)
 */
function formatPhoneNumber(input) {
  if (input == null || String(input).trim() === "") {
    throw new Error("Phone number is required");
  }

  let raw = String(input).trim().replace(/[\s\-().]/g, "");

  if (raw.startsWith("+")) {
    raw = raw.slice(1);
  }

  if (!/^\d+$/.test(raw)) {
    throw new Error("Phone number must contain digits only");
  }

  if (raw.startsWith("0") && raw.length === 10) {
    raw = `251${raw.slice(1)}`;
  }

  if (raw.startsWith("251") && raw.length === 12) {
    return raw;
  }

  if (raw.length === 9 && /^[79]\d{8}$/.test(raw)) {
    return `251${raw}`;
  }

  throw new Error(
    "Invalid phone number. Use 09XXXXXXXX, 2519XXXXXXXX, or +2519XXXXXXXX"
  );
}

function validatePhoneNumber(formatted) {
  if (!/^251[79]\d{8}$/.test(formatted)) {
    throw new Error(
      `Unsupported phone format after normalization: ${formatted}. Expected 2519XXXXXXXX or 2517XXXXXXXX`
    );
  }
  return true;
}

function containsUnicode(text) {
  return /[^\u0000-\u007F]/.test(text);
}

function validateSmsMessage(message) {
  if (message == null || String(message).trim() === "") {
    throw new Error("SMS message is required");
  }
  const text = String(message);
  const maxLen = containsUnicode(text) ? MAX_UNICODE_LENGTH : MAX_GSM_LENGTH;
  if (text.length > maxLen) {
    throw new Error(`SMS message exceeds maximum length of ${maxLen} characters`);
  }
  return text;
}

module.exports = {
  formatPhoneNumber,
  validatePhoneNumber,
  validateSmsMessage,
  containsUnicode,
  MAX_GSM_LENGTH,
  MAX_UNICODE_LENGTH,
};
