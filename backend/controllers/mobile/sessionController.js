const { validate: isUuid } = require("uuid");
const { Op } = require("sequelize");
const { EventSchedule, Event, EventParticipant } = require("../../models");
const { sendMobileError } = require("../../utils/mobile/mobileErrors");
const { formatMobileSession } = require("../../utils/mobile/formatMobileSession");
const { isApkAdmin } = require("../../utils/mobile/mobileRoles");
const { getMobileStaffScheduleStatusWhere } = require("../../utils/mobile/mobileSessionVisibility");
const { userCanReceiveSessionLink } = require("../../utils/userPermissions");

const eventInclude = {
  model: Event,
  as: "event",
  attributes: ["event_id", "title", "description", "created_by", "is_active"],
};

async function getVisibleScheduleIds(user) {
  if (isApkAdmin(user.apk_role)) {
    return null;
  }

  const rows = await EventParticipant.findAll({
    where: { user_id: user.user_id },
    attributes: ["schedule_id"],
  });

  return rows.map((row) => row.schedule_id);
}

async function userCanAccessSchedule(user, scheduleId) {
  if (isApkAdmin(user.apk_role)) return true;

  const participant = await EventParticipant.findOne({
    where: {
      user_id: user.user_id,
      schedule_id: scheduleId,
    },
    attributes: ["participant_id"],
  });

  return Boolean(participant);
}

const listSessions = async (req, res) => {
  try {
    const scheduleIds = await getVisibleScheduleIds(req.user);
    const where = {
      ...getMobileStaffScheduleStatusWhere(req.user),
    };

    if (scheduleIds !== null) {
      if (scheduleIds.length === 0) {
        return res.status(200).json([]);
      }
      where.schedule_id = { [Op.in]: scheduleIds };
    }

    const schedules = await EventSchedule.findAll({
      where,
      include: [eventInclude],
      order: [["start_date", "ASC"]],
    });

    const includeMeetingLink = await userCanReceiveSessionLink(req.user.user_id);
    const sessions = schedules.map((schedule) =>
      formatMobileSession(schedule, schedule.event, { includeMeetingLink })
    );

    return res.status(200).json(sessions);
  } catch (error) {
    console.error("Mobile listSessions error:", error);
    return sendMobileError(res, 500, "internal_error", "Internal server error.");
  }
};

const getSession = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isUuid(id)) {
      return sendMobileError(res, 400, "validation_error", "Invalid session id.");
    }

    const schedule = await EventSchedule.findByPk(id, {
      include: [eventInclude],
    });

    if (!schedule) {
      return sendMobileError(res, 404, "not_found", "Session not found.");
    }

    const allowed = await userCanAccessSchedule(req.user, id);
    if (!allowed) {
      return sendMobileError(res, 403, "forbidden", "You do not have access to this session.");
    }

    const includeMeetingLink = await userCanReceiveSessionLink(req.user.user_id);
    const session = formatMobileSession(schedule, schedule.event, {
      includeMeetingLink,
    });
    return res.status(200).json(session);
  } catch (error) {
    console.error("Mobile getSession error:", error);
    return sendMobileError(res, 500, "internal_error", "Internal server error.");
  }
};

module.exports = {
  listSessions,
  getSession,
};
