const { validate: isUuid } = require("uuid");
const { Op } = require("sequelize");
const { EventSchedule } = require("../../models");
const { sendMobileError } = require("../../utils/mobile/mobileErrors");
const { isApkAdmin } = require("../../utils/mobile/mobileRoles");
const {
  eventInclude,
  buildSessionWithBranchAttendance,
  getVisibleScheduleWhere,
  canViewBranch,
  userCanReceiveSessionLink,
  loadScheduleParticipants,
  loadMarkedByUserMap,
  formatMobileParticipant,
} = require("../../utils/mobile/mobileAttendanceService");

async function userCanAccessSchedule(user, scheduleId) {
  if (isApkAdmin(user.apk_role)) return true;

  const { EventParticipant } = require("../../models");
  const participant = await EventParticipant.findOne({
    where: { user_id: user.user_id, schedule_id: scheduleId },
    attributes: ["participant_id"],
  });
  return Boolean(participant);
}

const getSessionAttendance = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isUuid(id)) {
      return sendMobileError(res, 400, "validation_error", "Invalid session id.");
    }

    const schedule = await EventSchedule.findByPk(id, { include: [eventInclude] });
    if (!schedule) {
      return sendMobileError(res, 404, "not_found", "Session not found.");
    }

    const allowed = await userCanAccessSchedule(req.user, id);
    if (!allowed) {
      return sendMobileError(res, 403, "forbidden", "You do not have access to this session.");
    }

    const includeMeetingLink = await userCanReceiveSessionLink(req.user.user_id);
    const restrictToBranchId = null;

    const payload = await buildSessionWithBranchAttendance(schedule, {
      includeMeetingLink,
      restrictToBranchId,
    });

    return res.status(200).json(payload);
  } catch (error) {
    console.error("Mobile getSessionAttendance error:", error);
    return sendMobileError(res, 500, "internal_error", "Internal server error.");
  }
};

const listBranchSessionAttendance = async (req, res) => {
  try {
    const { branchId } = req.params;
    if (!isUuid(branchId)) {
      return sendMobileError(res, 400, "validation_error", "Invalid branch id.");
    }

    if (!canViewBranch(req.user, branchId)) {
      return sendMobileError(
        res,
        403,
        "forbidden",
        "You can only view your own branch."
      );
    }

    const where = await getVisibleScheduleWhere(req.user);
    const schedules = await EventSchedule.findAll({
      where,
      include: [eventInclude],
      order: [["start_date", "ASC"]],
    });

    const includeMeetingLink = await userCanReceiveSessionLink(req.user.user_id);
    const results = [];

    for (const schedule of schedules) {
      const aggregate = await buildSessionWithBranchAttendance(schedule, {
        includeMeetingLink,
      });
      results.push(aggregate);
    }

    return res.status(200).json(results);
  } catch (error) {
    console.error("Mobile listBranchSessionAttendance error:", error);
    return sendMobileError(res, 500, "internal_error", "Internal server error.");
  }
};

module.exports = {
  getSessionAttendance,
  listBranchSessionAttendance,
};
