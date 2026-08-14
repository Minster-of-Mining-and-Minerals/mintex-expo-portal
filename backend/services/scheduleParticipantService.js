const crypto = require("crypto");
const { v4: uuidv4 } = require("uuid");
const { Op } = require("sequelize");
const { EventParticipant, User, EventSchedule, Event } = require("../models");
const { getDescendantStructureIds } = require("../utils/structureTree");
const { getUserIdsWithPermission } = require("../utils/userPermissions");
const { sendInvitationEmail } = require("./broadcastService");
const { generateUniqueAttendanceCode } = require("../utils/attendanceCode");

const ACTIVE_SCHEDULE_STATUSES = Object.freeze(["UPCOMING", "ONGOING"]);

const generateQRToken = (userId, scheduleId) => {
  const data = `${userId}:${scheduleId}:${Date.now()}`;
  return crypto.createHash("sha256").update(data).digest("hex");
};

async function registerUserForSchedule(userId, scheduleId, options = {}) {
  const { sendInvitation = false } = options;

  const existing = await EventParticipant.findOne({
    where: { user_id: userId, schedule_id: scheduleId },
  });
  if (existing) {
    return { created: false, participant: existing };
  }

  const autoPresentUserIds = await getUserIdsWithPermission(
    [userId],
    "event_schedules",
    "auto_present"
  );
  const autoPresent = autoPresentUserIds.has(userId);
  const now = new Date();
  const attendanceCode = await generateUniqueAttendanceCode(EventParticipant, scheduleId);

  const participant = await EventParticipant.create({
    participant_id: uuidv4(),
    user_id: userId,
    schedule_id: scheduleId,
    attendance_code: attendanceCode,
    qr_token: generateQRToken(userId, scheduleId),
    invitation_status: "PENDING",
    attendance_status: autoPresent ? "PRESENT" : "ABSENT",
    is_checked_in: autoPresent,
    checked_in_at: autoPresent ? now : null,
    check_in_method: autoPresent ? "MANUAL" : null,
    created_at: now,
    updated_at: now,
  });

  if (sendInvitation) {
    sendInvitationEmail(participant.participant_id).catch((err) =>
      console.error(
        `Schedule invitation failed for ${participant.participant_id}:`,
        err
      )
    );
  }

  return { created: true, participant };
}

/**
 * Registers a user for all UPCOMING/ONGOING schedules in their sector tree.
 * Used when mobile staff (agent/event manager) are created or assigned.
 */
async function registerUserForActiveSchedulesInSector(
  userId,
  structureId,
  options = {}
) {
  const { sendInvitation = false } = options;

  if (!userId || !structureId) {
    return {
      registered_count: 0,
      skipped_count: 0,
      schedule_ids: [],
      errors: [],
    };
  }

  const user = await User.findByPk(userId, {
    attributes: ["user_id", "is_active", "structure_id"],
  });
  if (!user?.is_active) {
    return {
      registered_count: 0,
      skipped_count: 0,
      schedule_ids: [],
      errors: [],
    };
  }

  const schedules = await EventSchedule.findAll({
    where: { status: { [Op.in]: ACTIVE_SCHEDULE_STATUSES } },
    include: [
      {
        model: Event,
        as: "event",
        attributes: ["event_id", "structure_id", "is_active"],
        where: { is_active: true },
        required: true,
      },
    ],
  });

  const structureTreeCache = new Map();
  const resolveTree = async (eventStructureId) => {
    if (!structureTreeCache.has(eventStructureId)) {
      structureTreeCache.set(
        eventStructureId,
        await getDescendantStructureIds(eventStructureId)
      );
    }
    return structureTreeCache.get(eventStructureId);
  };

  let registered_count = 0;
  let skipped_count = 0;
  const schedule_ids = [];
  const errors = [];

  for (const schedule of schedules) {
    const eventStructureId = schedule.event?.structure_id;
    if (!eventStructureId) continue;

    const treeIds = await resolveTree(eventStructureId);
    if (!treeIds.includes(structureId)) {
      continue;
    }

    try {
      const result = await registerUserForSchedule(userId, schedule.schedule_id, {
        sendInvitation,
      });
      if (result.created) {
        registered_count += 1;
        schedule_ids.push(schedule.schedule_id);
      } else {
        skipped_count += 1;
      }
    } catch (error) {
      errors.push({
        scheduleId: schedule.schedule_id,
        message: error.message,
      });
    }
  }

  return {
    registered_count,
    skipped_count,
    schedule_ids,
    errors,
  };
}

/**
 * Registers all active users under a structure (and descendants) for a schedule,
 * then broadcasts invitation emails asynchronously.
 */
async function autoRegisterAndBroadcastForSchedule(scheduleId, eventStructureId) {
  const structureIds = await getDescendantStructureIds(eventStructureId);

  const users = await User.findAll({
    where: {
      structure_id: { [Op.in]: structureIds },
      is_active: true,
    },
    attributes: ["user_id"],
  });

  const participants = [];
  const errors = [];

  for (const user of users) {
    try {
      const result = await registerUserForSchedule(user.user_id, scheduleId, {
        sendInvitation: true,
      });
      if (result.created) {
        participants.push(result.participant);
      }
    } catch (error) {
      errors.push({ userId: user.user_id, message: error.message });
    }
  }

  return {
    registered_count: participants.length,
    skipped_count: users.length - participants.length - errors.length,
    error_count: errors.length,
    errors,
  };
}

const globalResendLocks = new Set();

/**
 * Identify participants whose latest SMS attempt for this schedule has FAILED or REJECTED.
 */
async function getFailedSmsParticipants(scheduleId) {
  const { NotificationLog } = require("../models");
  
  // Find all SMS event invitations that might belong to this schedule
  const logs = await NotificationLog.findAll({
    where: {
      channel: "SMS",
      notification_type: "EVENT_INVITATION",
      request_payload: {
        [Op.like]: `%"scheduleId":"${scheduleId}"%`
      }
    },
    order: [["created_at", "DESC"]], // ensures we process newest first per participant
    raw: true,
  });

  const latestStatusMap = new Map();

  for (const log of logs) {
    if (!log.request_payload) continue;
    try {
      const payload = JSON.parse(log.request_payload);
      const meta = payload.metadata || {};
      
      if (meta.scheduleId === scheduleId && meta.participantId) {
        // We only care about the most recent log per participant.
        // Because of 'DESC' ordering, the first one we see is the latest.
        if (!latestStatusMap.has(meta.participantId)) {
          latestStatusMap.set(meta.participantId, log.status);
        }
      }
    } catch (err) {
      // Ignore malformed historical payloads
    }
  }

  const eligibleIds = [];
  for (const [participantId, status] of latestStatusMap.entries()) {
    if (status === "FAILED" || status === "REJECTED") {
      eligibleIds.push(participantId);
    }
  }

  return eligibleIds;
}

/**
 * Safely trigger resends for failed SMS, reusing existing resend logic and queue.
 */
async function globalResendFailedSms(scheduleId) {
  if (globalResendLocks.has(scheduleId)) {
    const err = new Error("A global resend operation is already in progress for this schedule.");
    err.status = 409;
    throw err;
  }
  globalResendLocks.add(scheduleId);

  try {
    const eligibleIds = await getFailedSmsParticipants(scheduleId);
    if (eligibleIds.length === 0) {
      return { eligibleCount: 0, queuedCount: 0, skippedCount: 0 };
    }

    let queuedCount = 0;
    let skippedCount = 0;

    for (const participantId of eligibleIds) {
      try {
        // Re-use the existing individual resend logic
        await sendInvitationEmail(participantId);
        queuedCount++;
      } catch (err) {
        console.error(`Failed to queue resend for participant ${participantId}:`, err);
        skippedCount++;
      }
    }

    return {
      eligibleCount: eligibleIds.length,
      queuedCount,
      skippedCount,
    };
  } finally {
    globalResendLocks.delete(scheduleId);
  }
}

module.exports = {
  ACTIVE_SCHEDULE_STATUSES,
  registerUserForSchedule,
  registerUserForActiveSchedulesInSector,
  autoRegisterAndBroadcastForSchedule,
  getFailedSmsParticipants,
  globalResendFailedSms,
};
