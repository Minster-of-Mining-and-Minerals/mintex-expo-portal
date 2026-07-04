"use strict";

const { Op } = require("sequelize");
const { isApkAdmin, isApkCheckInStaff } = require("./mobileRoles");
const { ACTIVE_SCHEDULE_STATUSES } = require("../../services/scheduleParticipantService");

/**
 * Mobile staff (event manager / agent) only see live + upcoming sessions.
 * Admin sees all schedules.
 */
function getMobileStaffScheduleStatusWhere(user) {
  if (isApkAdmin(user?.apk_role)) {
    return {};
  }
  if (isApkCheckInStaff(user?.apk_role)) {
    return { status: { [Op.in]: ACTIVE_SCHEDULE_STATUSES } };
  }
  return {};
}

module.exports = {
  getMobileStaffScheduleStatusWhere,
};
