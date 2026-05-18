const {
  Event,
  EventSchedule,
  EventParticipant,
  EventClosureMedia,
  Structure,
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

/**
 * Participant structure_ids for a single schedule.
 */
async function getScheduleParticipantStructureIds(scheduleId, transaction) {
  const participants = await EventParticipant.findAll({
    where: { schedule_id: scheduleId },
    attributes: ["user_id"],
    include: [
      {
        model: User,
        as: "user",
        attributes: ["structure_id"],
        required: true,
      },
    ],
    transaction,
  });

  const ids = new Set();
  for (const p of participants) {
    const sid = p.user?.structure_id;
    if (sid) ids.add(sid);
  }
  return Array.from(ids);
}

/**
 * Structures that must upload session photos for this schedule:
 * - Event host structure
 * - Every participant structure on this schedule
 * - When host is parent: each direct child that participates on this schedule
 */
async function getRequiredStructureIds(scheduleId, transaction) {
  const schedule = await EventSchedule.findByPk(scheduleId, {
    attributes: ["schedule_id", "event_id"],
    transaction,
  });
  if (!schedule) return [];

  const event = await Event.findByPk(schedule.event_id, {
    attributes: ["structure_id"],
    transaction,
  });
  if (!event) return [];

  const structureIds = new Set([event.structure_id]);
  const participantStructureIds = await getScheduleParticipantStructureIds(
    scheduleId,
    transaction
  );

  for (const sid of participantStructureIds) {
    structureIds.add(sid);
  }

  const hostChildren = await Structure.findAll({
    where: { parent_id: event.structure_id, is_active: true },
    attributes: ["structure_id"],
    transaction,
  });

  if (hostChildren.length) {
    const childIdSet = new Set(hostChildren.map((c) => c.structure_id));
    for (const sid of participantStructureIds) {
      if (childIdSet.has(sid)) {
        structureIds.add(sid);
      }
    }
  }

  return Array.from(structureIds);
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

function structureHasPhotos(mediaRows, structureId) {
  return mediaRows.some(
    (m) => m.media_type === "SESSION_PHOTO" && m.structure_id === structureId
  );
}

async function getClosureValidation(scheduleId, transaction) {
  const schedule = await EventSchedule.findByPk(scheduleId, {
    include: [
      {
        model: Event,
        as: "event",
        attributes: ["event_id", "created_by", "structure_id", "title"],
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

  const requiredStructures = await getRequiredStructureIds(
    scheduleId,
    transaction
  );
  const mediaRows = await EventClosureMedia.findAll({
    where: { schedule_id: scheduleId },
    attributes: ["structure_id", "media_type"],
    transaction,
  });

  const missingStructures = [];
  for (const structureId of requiredStructures) {
    if (!structureHasPhotos(mediaRows, structureId)) {
      const structure = await Structure.findByPk(structureId, {
        attributes: ["name"],
        transaction,
      });
      missingStructures.push(structure?.name || structureId);
    }
  }

  if (missingStructures.length) {
    errors.push(
      `Session photos required from: ${missingStructures.join(", ")}`
    );
  }

  return {
    valid: errors.length === 0,
    errors,
    requiredStructures,
    recordingUploaded: Boolean(schedule.recording_attachment_id),
    missingStructureNames: missingStructures,
  };
}

async function buildClosurePayload(scheduleId, { includeMedia = true } = {}) {
  const schedule = await EventSchedule.findByPk(scheduleId, {
    include: [
      {
        model: Event,
        as: "event",
        attributes: ["event_id", "title", "structure_id", "created_by"],
        include: [
          {
            model: User,
            as: "creator",
            attributes: ["user_id", "full_name", "email"],
          },
          {
            model: Structure,
            as: "structure",
            attributes: ["structure_id", "name"],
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
        attributes: ["event_id", "title", "structure_id", "created_by"],
        include: [
          {
            model: User,
            as: "creator",
            attributes: ["user_id", "full_name", "email"],
          },
          {
            model: Structure,
            as: "structure",
            attributes: ["structure_id", "name"],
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

  const requiredStructureIds = await getRequiredStructureIds(scheduleId);
  const structures = await Structure.findAll({
    where: { structure_id: { [Op.in]: requiredStructureIds } },
    attributes: ["structure_id", "name", "parent_id"],
    order: [["name", "ASC"]],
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
          model: Structure,
          as: "structure",
          attributes: ["structure_id", "name"],
          required: false,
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
  const structureRequirements = structures.map((s) => ({
    structure_id: s.structure_id,
    name: s.name,
    parent_id: s.parent_id,
    has_photos: structureHasPhotos(photoMedia, s.structure_id),
    photo_count: photoMedia.filter((m) => m.structure_id === s.structure_id)
      .length,
  }));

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
    required_structures: structureRequirements,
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
  getScheduleParticipantStructureIds,
  getRequiredStructureIds,
  syncSessionClosureStatus,
  getClosureValidation,
  buildClosurePayload,
  structureHasPhotos,
};
