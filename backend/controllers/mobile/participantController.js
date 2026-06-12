const { validate: isUuid } = require("uuid");
const { sendMobileError } = require("../../utils/mobile/mobileErrors");
const { canViewBranch } = require("../../utils/mobile/mobileAttendanceService");
const { listBranchParticipants } = require("../../utils/mobile/mobileParticipantService");
const {
  SELF_STATUSES,
  VALID_STATUSES,
  formatParticipantInvitation,
  assertStaffCanManageParticipant,
} = require("../../utils/mobile/mobileParticipantInvitationService");
const { EventParticipant } = require("../../models");

const listForBranch = async (req, res) => {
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
        "You can only view participants for your own branch."
      );
    }

    const { sessionId } = req.query;
    if (sessionId && !isUuid(sessionId)) {
      return sendMobileError(res, 400, "validation_error", "Invalid session id.");
    }

    const participants = await listBranchParticipants(branchId, { sessionId });
    return res.status(200).json(participants);
  } catch (error) {
    console.error("Mobile listBranchParticipants error:", error);
    return sendMobileError(res, 500, "internal_error", "Internal server error.");
  }
};

const updateInvitationStatus = async (req, res) => {
  try {
    const { sessionId, participantId } = req.params;
    const { invitationStatus } = req.body;

    if (!isUuid(sessionId) || !isUuid(participantId)) {
      return sendMobileError(res, 400, "validation_error", "Invalid id.");
    }

    if (!VALID_STATUSES.includes(invitationStatus)) {
      return sendMobileError(res, 400, "validation_error", "Invalid invitation status.");
    }

    const participant = await EventParticipant.findOne({
      where: { participant_id: participantId, schedule_id: sessionId },
    });

    if (!participant) {
      return sendMobileError(res, 404, "not_found", "Participant not found.");
    }

    const isSelf = participant.user_id === req.user.user_id;

    if (isSelf) {
      if (!SELF_STATUSES.includes(invitationStatus)) {
        return sendMobileError(
          res,
          403,
          "forbidden",
          "You can only confirm or decline your own invitation."
        );
      }
    } else {
      const allowed = await assertStaffCanManageParticipant(req.user, participant);
      if (!allowed) {
        return sendMobileError(
          res,
          403,
          "forbidden",
          "event_participants:update_invitation required to update other participants."
        );
      }
    }

    await participant.update({
      invitation_status: invitationStatus,
      updated_at: new Date(),
    });

    return res.status(200).json(formatParticipantInvitation(participant));
  } catch (error) {
    console.error("Mobile updateInvitationStatus error:", error);
    return sendMobileError(res, 500, "internal_error", "Internal server error.");
  }
};

const updateMyInvitationStatus = async (req, res) => {
  try {
    const { sessionId } = req.params;
    const { invitationStatus } = req.body;

    if (!isUuid(sessionId)) {
      return sendMobileError(res, 400, "validation_error", "Invalid session id.");
    }

    if (!SELF_STATUSES.includes(invitationStatus)) {
      return sendMobileError(
        res,
        400,
        "validation_error",
        "Use CONFIRMED or CANCELLED for your RSVP."
      );
    }

    const participant = await EventParticipant.findOne({
      where: { schedule_id: sessionId, user_id: req.user.user_id },
    });

    if (!participant) {
      return sendMobileError(
        res,
        404,
        "not_found",
        "You are not registered for this session."
      );
    }

    await participant.update({
      invitation_status: invitationStatus,
      updated_at: new Date(),
    });

    return res.status(200).json(formatParticipantInvitation(participant));
  } catch (error) {
    console.error("Mobile updateMyInvitationStatus error:", error);
    return sendMobileError(res, 500, "internal_error", "Internal server error.");
  }
};

module.exports = {
  listForBranch,
  updateInvitationStatus,
  updateMyInvitationStatus,
};
