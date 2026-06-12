"use strict";

const { EventParticipant, User } = require("../../models");
const { isApkAdmin, isApkEventManager } = require("./mobileRoles");
const { getDescendantStructureIds } = require("../structureTree");

const VALID_STATUSES = ["PENDING", "SENT", "CONFIRMED", "CANCELLED"];
const SELF_STATUSES = ["CONFIRMED", "CANCELLED"];

function formatParticipantInvitation(participant) {
  return {
    participantId: participant.participant_id,
    sessionId: participant.schedule_id,
    userId: participant.user_id,
    invitationStatus: participant.invitation_status,
  };
}

async function assertStaffCanManageParticipant(user, participant) {
  if (isApkAdmin(user.apk_role)) return true;

  const { userHasPermission } = require("../userPermissions");
  const allowed = await userHasPermission(
    user.user_id,
    "event_participants",
    "update_invitation"
  );
  if (!allowed) return false;

  if (isApkEventManager(user.apk_role) && user.structure_id) {
    const participantUser = await User.findByPk(participant.user_id, {
      attributes: ["user_id", "structure_id"],
    });
    if (!participantUser?.structure_id) return false;
    const structureIds = await getDescendantStructureIds(user.structure_id);
    return structureIds.includes(participantUser.structure_id);
  }

  return false;
}

module.exports = {
  VALID_STATUSES,
  SELF_STATUSES,
  formatParticipantInvitation,
  assertStaffCanManageParticipant,
};
