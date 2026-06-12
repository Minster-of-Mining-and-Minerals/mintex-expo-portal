"use strict";

const { validate: isUuid } = require("uuid");
const { EventParticipant, EventSchedule } = require("../../models");
const { sendMobileError } = require("../../utils/mobile/mobileErrors");
const { getMobileSessionClosure } = require("../../utils/mobile/mobileSessionClosureService");
const {
  getUserPermissionKeys,
  userHasPermissionKey,
} = require("../../utils/mobile/mobilePermissions");
const { isApkAdmin } = require("../../utils/mobile/mobileRoles");

async function userCanAccessSchedule(user, scheduleId) {
  if (isApkAdmin(user.apk_role)) return true;

  const participant = await EventParticipant.findOne({
    where: { user_id: user.user_id, schedule_id: scheduleId },
    attributes: ["participant_id"],
  });
  return Boolean(participant);
}

const getSessionClosure = async (req, res) => {
  try {
    const { sessionId } = req.params;
    if (!isUuid(sessionId)) {
      return sendMobileError(res, 400, "validation_error", "Invalid session id.");
    }

    const permissions = req.user.permissions
      ? req.user.permissions
      : Array.from(await getUserPermissionKeys(req.user.user_id));
    req.user.permissions = permissions;

    const canView =
      userHasPermissionKey(permissions, "session_closure", "access") ||
      userHasPermissionKey(permissions, "session_closure", "view_submissions") ||
      userHasPermissionKey(permissions, "session_closure", "upload_photos");

    if (!canView) {
      return sendMobileError(
        res,
        403,
        "forbidden",
        "session_closure:access or view_submissions required."
      );
    }

    const allowed = await userCanAccessSchedule(req.user, sessionId);
    if (!allowed) {
      return sendMobileError(res, 403, "forbidden", "You do not have access to this session.");
    }

    const closure = await getMobileSessionClosure(sessionId);
    if (!closure) {
      return sendMobileError(res, 404, "not_found", "Session not found.");
    }

    return res.status(200).json(closure);
  } catch (error) {
    console.error("Mobile getSessionClosure error:", error);
    return sendMobileError(res, 500, "internal_error", "Internal server error.");
  }
};

module.exports = {
  getSessionClosure,
};
