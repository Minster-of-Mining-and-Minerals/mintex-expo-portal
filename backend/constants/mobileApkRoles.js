"use strict";

/** Static mobile APK role codes (seeded only; no CRUD APIs). */
const MOBILE_APK_ROLE_CODES = Object.freeze([
  "admin",
  "event_manager",
  "agent",
]);

const MOBILE_APK_ROLE_LABELS = Object.freeze({
  admin: "Admin",
  event_manager: "Event Manager",
  agent: "Agent",
});

function isValidMobileApkRole(code) {
  return typeof code === "string" && MOBILE_APK_ROLE_CODES.includes(code);
}

module.exports = {
  MOBILE_APK_ROLE_CODES,
  MOBILE_APK_ROLE_LABELS,
  isValidMobileApkRole,
};
