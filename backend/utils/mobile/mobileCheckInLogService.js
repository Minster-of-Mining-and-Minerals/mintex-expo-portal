"use strict";

const { Op } = require("sequelize");
const {
  CheckInLog,
  EventParticipant,
  EventSchedule,
  User,
} = require("../../models");
const { getDescendantStructureIds } = require("../structureTree");
const {
  getUserWithPermissionSources,
  collectPermissionKeysFromUser,
} = require("../userPermissions");
const { buildMobileCapabilities } = require("./mobilePermissions");

async function listMyCheckInLogs(userId, options = {}) {
  const { sessionId = null } = options;

  const logs = await CheckInLog.findAll({
    where: { scanned_by: userId },
    include: [
      {
        model: EventParticipant,
        as: "participant",
        required: false,
        include: [
          {
            model: User,
            as: "user",
            attributes: ["user_id", "full_name"],
          },
          {
            model: EventSchedule,
            as: "schedule",
            attributes: ["schedule_id", "title", "start_date"],
          },
        ],
      },
    ],
    order: [["scanned_at", "DESC"]],
  });

  const formatted = logs
    .map((log) => formatMobileCheckInLog(log))
    .filter((entry) => {
      if (!sessionId) return true;
      return entry.sessionId === sessionId;
    });

  return formatted;
}

function formatMobileCheckInLog(log) {
  const plain = log.get ? log.get({ plain: true }) : log;
  const participant = plain.participant;
  const schedule = participant?.schedule;

  return {
    id: plain.log_id,
    sessionId: participant?.schedule_id ?? schedule?.schedule_id ?? null,
    sessionTitle: schedule?.title?.trim() || undefined,
    sessionStartsAt: schedule?.start_date
      ? new Date(schedule.start_date).toISOString()
      : undefined,
    participantId: participant?.participant_id ?? null,
    participantName: participant?.user?.full_name ?? "Unknown participant",
    scanType: plain.scan_type,
    scanResult: plain.scan_result,
    scannedAt: plain.scanned_at
      ? new Date(plain.scanned_at).toISOString()
      : new Date().toISOString(),
  };
}

async function listBranchCheckInStaff(branchId) {
  const structureIds = await getDescendantStructureIds(branchId);

  const users = await User.findAll({
    where: {
      structure_id: { [Op.in]: structureIds },
      apk_role: "agent",
    },
    attributes: [
      "user_id",
      "full_name",
      "email",
      "phone_number",
      "is_active",
      "apk_role",
    ],
    order: [["full_name", "ASC"]],
  });

  const staff = [];
  for (const user of users) {
    const full = await getUserWithPermissionSources(user.user_id);
    const permissions = Array.from(collectPermissionKeysFromUser(full));
    const capabilities = buildMobileCapabilities(permissions);

    staff.push({
      userId: user.user_id,
      name: user.full_name,
      email: user.email,
      phone: user.phone_number || undefined,
      enabled: Boolean(user.is_active),
      permissions,
      canCheckInQr: capabilities.canCheckInQr,
      canCheckInManual: capabilities.canCheckInManual,
      canCheckIn: capabilities.canCheckInQr || capabilities.canCheckInManual,
    });
  }

  return staff;
}

module.exports = {
  listMyCheckInLogs,
  listBranchCheckInStaff,
};
