"use strict";

const { Op } = require("sequelize");

const {
  EventSchedule,
  Event,
  EventParticipant,
  User,
  Structure,
  CheckInLog,
} = require("../../models");
const { formatMobileSession } = require("./formatMobileSession");
const { userCanReceiveSessionLink } = require("../userPermissions");
const { isApkAdmin } = require("./mobileRoles");
const { getMobileStaffScheduleStatusWhere } = require("./mobileSessionVisibility");
const { getDescendantStructureIds } = require("../structureTree");

const eventInclude = {
  model: Event,
  as: "event",
  attributes: ["event_id", "title", "description", "created_by", "is_active"],
};

function mapWebAttendanceStatus(attendanceStatus) {
  if (attendanceStatus === "PRESENT" || attendanceStatus === "LATE") {
    return "present";
  }
  return "absent";
}

async function loadMarkedByUserMap(participantIds) {
  if (!participantIds.length) return new Map();

  const logs = await CheckInLog.findAll({
    where: {
      participant_id: { [Op.in]: participantIds },
      scan_result: "SUCCESS",
    },
    attributes: ["participant_id", "scanned_by", "scanned_at"],
    order: [["scanned_at", "DESC"]],
  });

  const map = new Map();
  for (const log of logs) {
    if (!map.has(log.participant_id)) {
      map.set(log.participant_id, log.scanned_by);
    }
  }
  return map;
}

function formatMobileParticipant(participant, markedByMap) {
  const user = participant.user;
  const payload = {
    participantId: participant.participant_id,
    userId: user.user_id,
    name: user.full_name,
    status: mapWebAttendanceStatus(participant.attendance_status),
  };

  if (participant.checked_in_at) {
    payload.markedAt = new Date(participant.checked_in_at).toISOString();
  }

  const markedBy = markedByMap.get(participant.participant_id);
  if (markedBy) {
    payload.markedByUserId = markedBy;
  }

  if (user.structure_id) {
    payload.structureId = user.structure_id;
  }
  if (user.structure?.name) {
    payload.structureName = user.structure.name;
  }

  if (participant.attendance_code) {
    payload.code = participant.attendance_code;
  }

  if (participant.invitation_status) {
    payload.invitationStatus = participant.invitation_status;
  }

  return payload;
}

async function loadScheduleParticipants(scheduleId) {
  return EventParticipant.findAll({
    where: { schedule_id: scheduleId },
    include: [
      {
        model: User,
        as: "user",
        attributes: [
          "user_id",
          "full_name",
          "email",
          "structure_id",
          "is_active",
        ],
        where: { is_active: true },
        required: true,
        include: [
          {
            model: Structure,
            as: "structure",
            attributes: ["structure_id", "name", "is_active"],
          },
        ],
      },
    ],
  });
}

function buildBranchSlice(structure, participantRows, markedByMap) {
  const participants = participantRows
    .map((row) => formatMobileParticipant(row, markedByMap))
    .sort((a, b) => a.name.localeCompare(b.name));

  const present = participants.filter((p) => p.status === "present").length;
  const total = participants.length;

  return {
    branchId: structure.structure_id,
    branchName: structure.name,
    total,
    present,
    absent: total - present,
    rate: total === 0 ? 0 : Math.round((present / total) * 100),
    participants,
  };
}

function summarizeBranches(branches) {
  const totalParticipants = branches.reduce((sum, b) => sum + b.total, 0);
  const totalPresent = branches.reduce((sum, b) => sum + b.present, 0);
  const overallRate =
    totalParticipants === 0
      ? 0
      : Math.round((totalPresent / totalParticipants) * 100);

  return { totalParticipants, totalPresent, overallRate };
}

async function groupParticipantsByStructure(participants) {
  const map = new Map();
  for (const participant of participants) {
    const structureId = participant.user?.structure_id;
    if (!structureId) continue;
    if (!map.has(structureId)) map.set(structureId, []);
    map.get(structureId).push(participant);
  }
  return map;
}

async function buildSessionWithBranchAttendance(schedule, options = {}) {
  const { branchFilter = null, restrictToBranchId = null } = options;

  const includeMeetingLink = options.includeMeetingLink ?? false;
  const session = formatMobileSession(schedule, schedule.event, {
    includeMeetingLink,
  });

  const participants = await loadScheduleParticipants(schedule.schedule_id);
  const markedByMap = await loadMarkedByUserMap(
    participants.map((p) => p.participant_id)
  );
  const byStructure = await groupParticipantsByStructure(participants);

  let branches;

  if (branchFilter) {
    const structure = await Structure.findByPk(branchFilter);
    if (!structure) {
      branches = [];
    } else {
      const structureIds = await getDescendantStructureIds(branchFilter);
      const rows = participants.filter((participant) =>
        structureIds.includes(participant.user?.structure_id)
      );
      branches = [buildBranchSlice(structure, rows, markedByMap)];
    }
  } else if (restrictToBranchId) {
    const structure = await Structure.findByPk(restrictToBranchId);
    if (!structure) {
      branches = [];
    } else {
      const structureIds = await getDescendantStructureIds(restrictToBranchId);
      const rows = participants.filter((participant) =>
        structureIds.includes(participant.user?.structure_id)
      );
      branches = [buildBranchSlice(structure, rows, markedByMap)];
    }
  } else {
    const structures = await Structure.findAll({
      where: { is_active: true },
      order: [["name", "ASC"]],
    });

    branches = structures.map((structure) =>
      buildBranchSlice(
        structure,
        byStructure.get(structure.structure_id) || [],
        markedByMap
      )
    );
  }

  const totals = summarizeBranches(branches);

  return {
    session,
    branches,
    ...totals,
  };
}

async function getVisibleScheduleWhere(user) {
  const staffStatusWhere = getMobileStaffScheduleStatusWhere(user);

  if (isApkAdmin(user.apk_role)) {
    return staffStatusWhere;
  }

  const rows = await EventParticipant.findAll({
    where: { user_id: user.user_id },
    attributes: ["schedule_id"],
  });
  const scheduleIds = rows.map((row) => row.schedule_id);
  if (scheduleIds.length === 0) {
    return { schedule_id: { [Op.in]: [] }, ...staffStatusWhere };
  }
  return { schedule_id: { [Op.in]: scheduleIds }, ...staffStatusWhere };
}

function canViewBranch(user, branchId) {
  if (isApkAdmin(user.apk_role)) return true;
  return user.structure_id === branchId;
}

module.exports = {
  eventInclude,
  mapWebAttendanceStatus,
  formatMobileParticipant,
  loadScheduleParticipants,
  loadMarkedByUserMap,
  buildSessionWithBranchAttendance,
  getVisibleScheduleWhere,
  canViewBranch,
  userCanReceiveSessionLink,
};
