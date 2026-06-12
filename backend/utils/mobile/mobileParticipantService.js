"use strict";

const { Op } = require("sequelize");
const {
  User,
  Structure,
  EventParticipant,
  EventSchedule,
  sequelize,
} = require("../../models");
const { getDescendantStructureIds } = require("../structureTree");
const { formatMobileBranchParticipant } = require("./formatMobileBranchParticipant");

async function loadLatestAttendanceCodes(userIds) {
  if (!userIds.length) return new Map();

  const rows = await EventParticipant.findAll({
    where: { user_id: { [Op.in]: userIds } },
    attributes: ["user_id", "attendance_code"],
    include: [
      {
        model: EventSchedule,
        as: "schedule",
        attributes: ["start_date"],
        required: true,
      },
    ],
    order: [[{ model: EventSchedule, as: "schedule" }, "start_date", "DESC"]],
  });

  const codeByUserId = new Map();
  for (const row of rows) {
    if (!codeByUserId.has(row.user_id) && row.attendance_code) {
      codeByUserId.set(row.user_id, row.attendance_code);
    }
  }
  return codeByUserId;
}

async function loadSessionAttendanceCodes(sessionId, userIds) {
  if (!userIds.length) return new Map();

  const rows = await EventParticipant.findAll({
    where: {
      schedule_id: sessionId,
      user_id: { [Op.in]: userIds },
    },
    attributes: ["user_id", "attendance_code"],
  });

  return new Map(
    rows
      .filter((row) => row.attendance_code)
      .map((row) => [row.user_id, row.attendance_code])
  );
}

async function loadParticipantUserIds(userIds) {
  if (!userIds.length) return new Set();

  const rows = await EventParticipant.findAll({
    where: { user_id: { [Op.in]: userIds } },
    attributes: [
      [sequelize.fn("DISTINCT", sequelize.col("user_id")), "user_id"],
    ],
    raw: true,
  });

  return new Set(rows.map((row) => row.user_id));
}

/**
 * Lists users in a branch (structure subtree) who are registered on at least
 * one event schedule — mirrors the web participant roster.
 */
async function listBranchParticipants(branchId, options = {}) {
  const { sessionId = null } = options;
  const structureIds = await getDescendantStructureIds(branchId);

  const users = await User.findAll({
    where: {
      structure_id: { [Op.in]: structureIds },
    },
    attributes: [
      "user_id",
      "full_name",
      "email",
      "phone_number",
      "structure_id",
      "is_active",
      "created_at",
      "updated_at",
    ],
    include: [
      {
        model: Structure,
        as: "structure",
        attributes: ["structure_id", "name"],
      },
    ],
    order: [["full_name", "ASC"]],
  });

  if (!users.length) return [];

  const userIds = users.map((user) => user.user_id);
  const participantUserIds = await loadParticipantUserIds(userIds);

  const rosterUsers = users.filter((user) =>
    participantUserIds.has(user.user_id)
  );
  if (!rosterUsers.length) return [];

  const rosterUserIds = rosterUsers.map((user) => user.user_id);
  const codeByUserId = sessionId
    ? await loadSessionAttendanceCodes(sessionId, rosterUserIds)
    : await loadLatestAttendanceCodes(rosterUserIds);

  return rosterUsers.map((user) =>
    formatMobileBranchParticipant(user, {
      branchId,
      code: codeByUserId.get(user.user_id),
    })
  );
}

module.exports = {
  listBranchParticipants,
};
