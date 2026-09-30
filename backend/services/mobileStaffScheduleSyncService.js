"use strict";

const { User } = require("../models");
const {
  registerUserForAllActiveSchedules,
} = require("./scheduleParticipantService");

const STAFF_APK_ROLES = new Set(["event_manager", "agent"]);

async function syncMobileStaffToActiveSchedules(userId, apkRole, structureId) {
  if (!STAFF_APK_ROLES.has(apkRole)) {
    return { registered_count: 0, skipped_count: 0, schedule_ids: [], errors: [] };
  }

  try {
    return await registerUserForAllActiveSchedules(
      userId,
      { sendInvitation: false }
    );
  } catch (error) {
    console.error("syncMobileStaffToActiveSchedules error:", error);
    return {
      registered_count: 0,
      skipped_count: 0,
      schedule_ids: [],
      errors: [{ message: error.message }],
    };
  }
}

module.exports = {
  syncMobileStaffToActiveSchedules,
  STAFF_APK_ROLES,
};
