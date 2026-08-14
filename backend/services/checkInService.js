"use strict";

const {
  EventParticipant,
  EventSchedule,
  CheckInLog,
  User,
  sequelize,
} = require("../models");
const { v4: uuidv4 } = require("uuid");
const { getDescendantStructureIds } = require("../utils/structureTree");
const { isApkAdmin } = require("../utils/mobile/mobileRoles");

function isApkCheckInStaff(apkRole) {
  return apkRole === "event_manager" || apkRole === "agent";
}

class CheckInError extends Error {
  constructor(status, code, message, extra = {}) {
    super(message);
    this.name = "CheckInError";
    this.status = status;
    this.code = code;
    this.extra = extra;
  }
}

function resolveAttendanceStatus(_schedule, now, checkInEnd) {
  // PRESENT: check_in_start … check_in_end (window enforced by assertCheckInWindow)
  // LATE: after check_in_end while allow_late_check_in grace is still open
  if (now <= checkInEnd) {
    return "PRESENT";
  }
  return "LATE";
}

function assertCheckInWindow(schedule, now) {
  if (schedule.status !== "ONGOING") {
    throw new CheckInError(
      400,
      "schedule_not_ongoing",
      `Check-in is only allowed for ongoing schedules. Current status: ${schedule.status}`
    );
  }

  const checkInStart = new Date(schedule.check_in_start);
  const checkInEnd = new Date(schedule.check_in_end);

  let checkInDeadline = checkInEnd;
  if (schedule.allow_late_check_in) {
    checkInDeadline = new Date(
      checkInEnd.getTime() + schedule.late_after_minutes * 60000
    );
  }

  if (now < checkInStart) {
    throw new CheckInError(
      400,
      "check_in_not_started",
      "Check-in hasn't started yet"
    );
  }

  if (now > checkInDeadline) {
    throw new CheckInError(
      400,
      "check_in_ended",
      schedule.allow_late_check_in
        ? "Check-in period (including late window) has ended"
        : "Check-in period has ended"
    );
  }

  return { checkInEnd };
}

async function assertScannerCanMarkParticipant(scanner, participant) {
  if (!scanner?.apk_role) {
    return;
  }

  if (isApkAdmin(scanner.apk_role)) {
    return;
  }

  if (!scanner.structure_id) {
    throw new CheckInError(
      403,
      "forbidden",
      "You must be assigned to a branch before checking in participants."
    );
  }

  let participantUser = participant.user;
  if (!participantUser?.structure_id) {
    participantUser = await User.findByPk(participant.user_id, {
      attributes: ["user_id", "structure_id"],
    });
  }

  if (!participantUser?.structure_id) {
    throw new CheckInError(
      403,
      "forbidden",
      "Participant is not assigned to a branch."
    );
  }

  const structureIds = await getDescendantStructureIds(scanner.structure_id);
  if (!structureIds.includes(participantUser.structure_id)) {
    throw new CheckInError(
      403,
      "forbidden",
      "You can only check in participants in your branch."
    );
  }
}

async function logCheckInAttempt(
  t,
  {
    participant_id = null,
    scanned_by = null,
    scan_type,
    scan_result,
    device_info,
    ip_address,
    scanned_at = new Date(),
  }
) {
  return CheckInLog.create(
    {
      log_id: uuidv4(),
      participant_id,
      scanned_by,
      scan_type,
      scan_result,
      scanned_at,
      device_info,
      ip_address,
    },
    { transaction: t }
  );
}

async function performCheckIn({
  participant,
  scan_type,
  scanned_by,
  scanner,
  device_info,
  ip_address,
}) {
  const t = await sequelize.transaction();

  try {
    await assertScannerCanMarkParticipant(scanner, participant);

    if (participant.is_checked_in) {
      await logCheckInAttempt(t, {
        participant_id: participant.participant_id,
        scanned_by,
        scan_type,
        scan_result: "ALREADY_USED",
        device_info,
        ip_address,
      });
      await t.commit();
      throw new CheckInError(400, "already_checked_in", "Already checked in", {
        participant_id: participant.participant_id,
      });
    }

    const now = new Date();
    const schedule = participant.schedule;
    const { checkInEnd } = assertCheckInWindow(schedule, now);
    const attendanceStatus = resolveAttendanceStatus(schedule, now, checkInEnd);

    await participant.update(
      {
        attendance_status: attendanceStatus,
        is_checked_in: true,
        checked_in_at: now,
        check_in_method: scan_type,
        updated_at: now,
      },
      { transaction: t }
    );

    const checkInLog = await logCheckInAttempt(t, {
      participant_id: participant.participant_id,
      scanned_by,
      scan_type,
      scan_result: "SUCCESS",
      device_info,
      ip_address,
      scanned_at: now,
    });

    await t.commit();

    return {
      participant,
      schedule,
      attendanceStatus,
      checkedInAt: now,
      checkInLog,
    };
  } catch (error) {
    if (!t.finished) await t.rollback();
    throw error;
  }
}

/**
 * When an event manager or agent checks someone in, mark them present too —
 * they are physically at the session running check-in.
 */
async function tryAutoCheckInScannerStaff({
  checkedInParticipantId,
  scheduleId,
  scanned_by,
  scanner,
  scan_type,
  device_info,
  ip_address,
}) {
  if (!scanned_by || !scanner?.apk_role || isApkAdmin(scanner.apk_role)) {
    return;
  }
  if (!isApkCheckInStaff(scanner.apk_role)) {
    return;
  }

  const selfParticipant = await EventParticipant.findOne({
    where: {
      schedule_id: scheduleId,
      user_id: scanned_by,
    },
    include: [
      {
        model: EventSchedule,
        as: "schedule",
      },
      {
        model: User,
        as: "user",
        attributes: [
          "user_id",
          "full_name",
          "email",
          "phone_number",
          "structure_id",
        ],
      },
    ],
  });

  if (!selfParticipant || selfParticipant.is_checked_in) {
    return;
  }
  if (selfParticipant.participant_id === checkedInParticipantId) {
    return;
  }

  try {
    await performCheckIn({
      participant: selfParticipant,
      scan_type,
      scanned_by,
      scanner,
      device_info,
      ip_address,
    });
  } catch (error) {
    if (error instanceof CheckInError && error.code === "already_checked_in") {
      return;
    }
    if (error instanceof CheckInError) {
      console.warn("Scanner auto check-in skipped:", error.message);
      return;
    }
    throw error;
  }
}

async function loadParticipantByCode(attendance_code, schedule_id) {
  if (!schedule_id) {
    throw new CheckInError(400, "validation_error", "schedule_id is required for code check-in");
  }
  const where = { attendance_code, schedule_id };

  return EventParticipant.findOne({
    where,
    include: [
      {
        model: EventSchedule,
        as: "schedule",
      },
      {
        model: User,
        as: "user",
        attributes: [
          "user_id",
          "full_name",
          "email",
          "phone_number",
          "structure_id",
        ],
      },
    ],
  });
}

async function loadParticipantByQrToken(qr_token) {
  return EventParticipant.findOne({
    where: { qr_token },
    include: [
      {
        model: EventSchedule,
        as: "schedule",
      },
      {
        model: User,
        as: "user",
        attributes: [
          "user_id",
          "full_name",
          "email",
          "phone_number",
          "structure_id",
        ],
      },
    ],
  });
}

async function checkInByCode({
  attendance_code,
  schedule_id,
  scanned_by,
  scanner,
  device_info,
  ip_address,
}) {
  const participant = await loadParticipantByCode(attendance_code, schedule_id);

  if (!participant) {
    const t = await sequelize.transaction();
    try {
      await logCheckInAttempt(t, {
        scanned_by,
        scan_type: "MANUAL",
        scan_result: "INVALID",
        device_info,
        ip_address,
      });
      await t.commit();
    } catch (error) {
      if (!t.finished) await t.rollback();
      throw error;
    }

    throw new CheckInError(404, "invalid_code", "Invalid attendance code");
  }

  const result = await performCheckIn({
    participant,
    scan_type: "MANUAL",
    scanned_by,
    scanner,
    device_info,
    ip_address,
  });

  await tryAutoCheckInScannerStaff({
    checkedInParticipantId: result.participant.participant_id,
    scheduleId: result.schedule.schedule_id,
    scanned_by,
    scanner,
    scan_type: "MANUAL",
    device_info,
    ip_address,
  });

  return result;
}

async function checkInByQr({
  qr_token,
  scanned_by,
  scanner,
  device_info,
  ip_address,
}) {
  const participant = await loadParticipantByQrToken(qr_token);

  if (!participant) {
    const t = await sequelize.transaction();
    try {
      await logCheckInAttempt(t, {
        scanned_by,
        scan_type: "QR",
        scan_result: "INVALID",
        device_info,
        ip_address,
      });
      await t.commit();
    } catch (error) {
      if (!t.finished) await t.rollback();
      throw error;
    }

    throw new CheckInError(404, "invalid_qr", "Invalid QR code");
  }

  const result = await performCheckIn({
    participant,
    scan_type: "QR",
    scanned_by,
    scanner,
    device_info,
    ip_address,
  });

  await tryAutoCheckInScannerStaff({
    checkedInParticipantId: result.participant.participant_id,
    scheduleId: result.schedule.schedule_id,
    scanned_by,
    scanner,
    scan_type: "QR",
    device_info,
    ip_address,
  });

  return result;
}

module.exports = {
  CheckInError,
  checkInByCode,
  checkInByQr,
  resolveAttendanceStatus,
  assertCheckInWindow,
};
