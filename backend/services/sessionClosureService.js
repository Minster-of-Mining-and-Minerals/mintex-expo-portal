const {
  Event,
  EventSchedule,
  EventParticipant,
  EventClosureMedia,
  User,
  Attachment,
} = require("../models");
const { Op } = require("sequelize");

/**
 * A schedule is ready for session closure when its operational status is COMPLETED.
 */
function isScheduleReadyForClosure(schedule) {
  return schedule?.status === "COMPLETED";
}



async function syncSessionClosureStatus(scheduleId, transaction) {
  const schedule = await EventSchedule.findByPk(scheduleId, { transaction });
  if (!schedule || schedule.closure_status === "CLOSED") return schedule;

  if (schedule.status === "CANCELLED") {
    if (schedule.closure_status !== "NOT_APPLICABLE") {
      await schedule.update(
        { closure_status: "NOT_APPLICABLE", updated_at: new Date() },
        { transaction }
      );
    }
    return schedule;
  }

  const ready = isScheduleReadyForClosure(schedule);
  const nextStatus = ready ? "PENDING_CLOSURE" : "NOT_APPLICABLE";

  if (schedule.closure_status !== nextStatus) {
    await schedule.update(
      { closure_status: nextStatus, updated_at: new Date() },
      { transaction }
    );
  }

  return schedule;
}

function hasPhotos(mediaRows) {
  return mediaRows.some(
    (m) => m.media_type === "SESSION_PHOTO"
  );
}

async function getClosureValidation(scheduleId, transaction) {
  const schedule = await EventSchedule.findByPk(scheduleId, {
    include: [
      {
        model: Event,
        as: "event",
        attributes: ["event_id", "created_by", "title"],
      },
    ],
    transaction,
  });

  if (!schedule) {
    return { valid: false, errors: ["Schedule not found"] };
  }

  await syncSessionClosureStatus(scheduleId, transaction);
  await schedule.reload({ transaction });

  const errors = [];

  if (schedule.closure_status === "CLOSED") {
    return { valid: false, errors: ["Session is already closed"] };
  }

  if (schedule.status !== "COMPLETED") {
    errors.push(
      "Session is not ready for closure. The schedule must be completed first."
    );
    return { valid: false, errors };
  }

  if (schedule.closure_status !== "PENDING_CLOSURE") {
    errors.push("Session is not in the closure phase.");
    return { valid: false, errors };
  }

  if (!schedule.recording_attachment_id) {
    errors.push(
      "Session recording/video must be uploaded by the event creator."
    );
  }

  const mediaRows = await EventClosureMedia.findAll({
    where: { schedule_id: scheduleId },
    attributes: ["media_type"],
    transaction,
  });

  if (!hasPhotos(mediaRows)) {
    errors.push("At least one session photo is required.");
  }

  return {
    valid: errors.length === 0,
    errors,
    recordingUploaded: Boolean(schedule.recording_attachment_id),
  };
}

async function buildClosurePayload(scheduleId, { includeMedia = true } = {}) {
  const schedule = await EventSchedule.findByPk(scheduleId, {
    include: [
      {
        model: Event,
        as: "event",
        attributes: ["event_id", "title", "created_by"],
        include: [
          {
            model: User,
            as: "creator",
            attributes: ["user_id", "full_name", "email"],
          },
        ],
      },
      {
        model: Attachment,
        as: "recordingAttachment",
        attributes: ["attachment_id", "file_name", "file_path"],
      },
    ],
  });

  if (!schedule) return null;

  await syncSessionClosureStatus(scheduleId);
  await schedule.reload({
    include: [
      {
        model: Event,
        as: "event",
        attributes: ["event_id", "title", "created_by"],
        include: [
          {
            model: User,
            as: "creator",
            attributes: ["user_id", "full_name", "email"],
          },
        ],
      },
      {
        model: Attachment,
        as: "recordingAttachment",
        attributes: ["attachment_id", "file_name", "file_path"],
      },
    ],
  });



  let media = [];
  if (includeMedia) {
    media = await EventClosureMedia.findAll({
      where: { schedule_id: scheduleId },
      include: [
        {
          model: Attachment,
          as: "attachment",
          attributes: ["attachment_id", "file_name", "file_path"],
        },

        {
          model: User,
          as: "uploader",
          attributes: ["user_id", "full_name"],
        },
      ],
      order: [["created_at", "ASC"]],
    });
  }

  const photoMedia = media.filter((m) => m.media_type === "SESSION_PHOTO");


  const validation = await getClosureValidation(scheduleId, null);

  const plain = schedule.get({ plain: true });
  if (plain.recordingAttachment?.file_path) {
    plain.recordingAttachment.file_path = String(
      plain.recordingAttachment.file_path
    ).replace(/\\/g, "/");
  }

  return {
    schedule: {
      schedule_id: plain.schedule_id,
      event_id: plain.event_id,
      title: plain.title,
      status: plain.status,
      closure_status: plain.closure_status,
      closed_at: plain.closed_at,
      closed_by: plain.closed_by,
      recording_attachment_id: plain.recording_attachment_id,
      start_date: plain.start_date,
      end_date: plain.end_date,
      recordingAttachment: plain.recordingAttachment,
      event: plain.event,
    },
    required_structures: [],
    media: media.map((m) => {
      const row = m.get({ plain: true });
      if (row.attachment?.file_path) {
        row.attachment.file_path = String(row.attachment.file_path).replace(
          /\\/g,
          "/"
        );
      }
      return row;
    }),
    can_finalize: validation.valid,
    validation_errors: validation.errors,
    is_ready_for_closure: plain.closure_status === "PENDING_CLOSURE",
  };
}

module.exports = {
  isScheduleReadyForClosure,
  syncSessionClosureStatus,
  getClosureValidation,
  buildClosurePayload,
  hasPhotos,
};
