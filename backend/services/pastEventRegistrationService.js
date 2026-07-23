"use strict";

const path = require("path");
const fs = require("fs");
const { v4: uuidv4 } = require("uuid");
const { Op } = require("sequelize");
const {
  Event,
  EventSchedule,
  EventClosureMedia,
  Attachment,
  Structure,
  sequelize,
} = require("../models");
const { isPastEventRegistrationEnabled } = require("./portalSettingsService");
const {
  calendarDayKey,
  nowUtc,
  zonedLocalDateTimeToUtc,
  isMondayDateString,
  getAppTimeZone,
} = require("../utils/datetime");
const { assertPortalSessionTimeWindow } = require("../utils/portalSessionTime");
const {
  isValidScheduleWindow,
  parseScheduleDate,
} = require("../utils/scheduleStatus");
const {
  parsePagination,
  buildMeta,
  buildSearchCondition,
  mergeWhere,
} = require("../utils/pagination");
const { buildPublicFileUrl } = require("./publicEventPortalService");
const {
  publishSchedule,
  unpublishSchedule,
} = require("./schedulePublicationService");

const VIDEO_MIME_PREFIX = "video/";

function buildServiceError(message, status = 400) {
  const err = new Error(message);
  err.status = status;
  return err;
}

async function getRootStructure(transaction) {
  const root = await Structure.findOne({
    where: { parent_id: null, is_active: true },
    order: [["created_at", "ASC"]],
    transaction,
  });

  if (!root) {
    throw buildServiceError(
      "Root structure is not configured. Contact an administrator.",
      500
    );
  }

  return root;
}

async function assertMaxOneSessionPerDay(
  eventId,
  startDate,
  transaction,
  excludeScheduleId = null
) {
  const dayKey = calendarDayKey(startDate, getAppTimeZone());
  const candidates = await EventSchedule.findAll({
    where: {
      event_id: eventId,
      status: { [Op.ne]: "CANCELLED" },
      ...(excludeScheduleId
        ? { schedule_id: { [Op.ne]: excludeScheduleId } }
        : {}),
    },
    attributes: ["schedule_id", "start_date"],
    transaction,
  });

  for (const existing of candidates) {
    const existingStart = parseScheduleDate(existing.start_date);
    if (
      existingStart &&
      calendarDayKey(existingStart, getAppTimeZone()) === dayKey
    ) {
      throw buildServiceError(
        "A session already exists for this event on the selected date.",
        409
      );
    }
  }
}

function parseRemoveAttachmentIds(raw) {
  if (raw == null || raw === "") return [];
  if (Array.isArray(raw)) return raw.map(String);
  try {
    const parsed = JSON.parse(String(raw));
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return String(raw)
      .split(",")
      .map((value) => value.trim())
      .filter(Boolean);
  }
}

function validatePastRegistrationFields(input, options = {}) {
  const { requireSubmitter = true } = options;

  const eventId = String(input.event_id || "").trim();
  const topic = String(input.topic || "").trim();
  const presenter = String(input.presenter || "").trim();
  const sessionDate = String(input.session_date || "").trim();
  const startTime = String(input.start_time || "").trim();
  const endTime = String(input.end_time || "").trim();
  const submitterName = String(input.submitter_name || "").trim();

  if (!eventId) throw buildServiceError("Event is required.");
  if (!topic) throw buildServiceError("Session topic is required.");
  if (!presenter) throw buildServiceError("Presenter is required.");
  if (!sessionDate) throw buildServiceError("Session date is required.");
  if (!startTime) throw buildServiceError("Start time is required.");
  if (!endTime) throw buildServiceError("End time is required.");
  if (requireSubmitter && !submitterName) {
    throw buildServiceError("Submitter name is required.");
  }

  if (!isMondayDateString(sessionDate)) {
    throw buildServiceError("Session date must be a Monday.");
  }

  assertPortalSessionTimeWindow(startTime, endTime);

  const start = zonedLocalDateTimeToUtc(sessionDate, startTime);
  const end = zonedLocalDateTimeToUtc(sessionDate, endTime);

  if (!start || !end) {
    throw buildServiceError("Invalid session date or time.");
  }

  if (start >= end) {
    throw buildServiceError("End time must be after start time.");
  }

  if (!isValidScheduleWindow(start, end)) {
    throw buildServiceError(
      "Session must stay within the same calendar day and cannot exceed 24 hours."
    );
  }

  const now = nowUtc();
  if (end.getTime() >= now.getTime()) {
    throw buildServiceError("Only past sessions can be registered.");
  }

  return {
    eventId,
    topic,
    presenter,
    sessionDate,
    startTime,
    endTime,
    submitterName,
    start,
    end,
  };
}

async function loadPastPortalSchedule(scheduleId, transaction = null) {
  const schedule = await EventSchedule.findByPk(scheduleId, {
    include: [
      {
        model: Event,
        as: "event",
        attributes: ["event_id", "title"],
      },
      {
        model: EventClosureMedia,
        as: "closureMedia",
        include: [{ model: Attachment, as: "attachment" }],
      },
      {
        model: Attachment,
        as: "recordingAttachment",
        required: false,
      },
    ],
    transaction,
  });

  if (!schedule || schedule.registration_source !== "PUBLIC_PAST") {
    throw buildServiceError("Past portal submission not found.", 404);
  }

  return schedule;
}

async function deleteAttachmentFiles(attachment, transaction) {
  if (!attachment) return;
  const filePath = attachment.file_path;
  await attachment.destroy({ transaction });
  try {
    if (filePath && fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  } catch {
    // ignore file cleanup errors
  }
}

async function syncRecordingAttachmentId(schedule, transaction) {
  const mediaRows = await EventClosureMedia.findAll({
    where: { schedule_id: schedule.schedule_id },
    include: [{ model: Attachment, as: "attachment", required: true }],
    order: [["created_at", "ASC"]],
    transaction,
  });

  const recordingRow = mediaRows.find((row) => row.media_type === "RECORDING");
  const recordingId = recordingRow?.attachment_id || null;

  await schedule.update(
    { recording_attachment_id: recordingId, updated_at: new Date() },
    { transaction }
  );
}

async function listActiveEventsForAdmin() {
  const events = await Event.findAll({
    where: { is_active: true },
    attributes: ["event_id", "title", "structure_id"],
    order: [["title", "ASC"]],
  });

  return events.map((event) => {
    const plain = event.get({ plain: true });
    return {
      event_id: plain.event_id,
      title: plain.title,
      structure_id: plain.structure_id,
    };
  });
}

async function listActiveEventsForRegistration() {
  const enabled = await isPastEventRegistrationEnabled();
  if (!enabled) {
    throw buildServiceError(
      "Golden Monday past event registration is currently disabled.",
      403
    );
  }

  const events = await Event.findAll({
    where: { is_active: true },
    attributes: ["event_id", "title", "structure_id"],
    order: [["title", "ASC"]],
  });

  return events.map((event) => {
    const plain = event.get({ plain: true });
    return {
      event_id: plain.event_id,
      title: plain.title,
      structure_id: plain.structure_id,
    };
  });
}

function classifyMediaType(mimetype, mediaTypeOverride = null) {
  if (mediaTypeOverride === "REFERENCE_DOCUMENT") {
    return "REFERENCE_DOCUMENT";
  }
  return String(mimetype || "").startsWith(VIDEO_MIME_PREFIX)
    ? "RECORDING"
    : "SESSION_PHOTO";
}

async function persistUploadedFiles(files, transaction, options = {}) {
  const { mediaTypeOverride = null } = options;
  const uploadDir = path.join("uploads", "attachments");
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }

  const saved = [];

  for (const file of files) {
    const newPath = path.join(uploadDir, file.filename);
    fs.copyFileSync(file.path, newPath);
    fs.unlinkSync(file.path);

    const attachment = await Attachment.create(
      {
        file_name: file.filename,
        file_path: newPath,
        uploaded_by: null,
        created_at: new Date(),
      },
      { transaction }
    );

    saved.push({
      attachment,
      mediaType: classifyMediaType(file.mimetype, mediaTypeOverride),
    });
  }

  return saved;
}

function cleanupTempFiles(files) {
  for (const file of files || []) {
    try {
      if (file?.path && fs.existsSync(file.path)) {
        fs.unlinkSync(file.path);
      }
    } catch {
      // ignore cleanup errors
    }
  }
}

/**
 * @param {{
 *   event_id: string;
 *   topic: string;
 *   presenter: string;
 *   session_date: string;
 *   start_time: string;
 *   end_time: string;
 *   submitter_name: string;
 *   files: import('multer').File[];
 * }} input
 */
async function submitPastEventRegistration(input) {
  const enabled = await isPastEventRegistrationEnabled();
  if (!enabled) {
    throw buildServiceError(
      "Golden Monday past event registration is currently disabled.",
      403
    );
  }

  const files = input.files || [];
  const referenceFiles = input.reference_files || [];
  if (!files.length) {
    throw buildServiceError("At least one image or video attachment is required.");
  }

  const validated = validatePastRegistrationFields(input);
  const {
    eventId,
    topic,
    presenter,
    submitterName,
    start,
    end,
  } = validated;

  const transaction = await sequelize.transaction();

  try {
    const event = await Event.findByPk(eventId, { transaction });
    if (!event || !event.is_active) {
      throw buildServiceError("Selected event was not found or is inactive.", 404);
    }

    await assertMaxOneSessionPerDay(eventId, start, transaction);

    const rootStructure = await getRootStructure(transaction);
    const savedFiles = await persistUploadedFiles(files, transaction);
    const savedReferenceFiles = referenceFiles.length
      ? await persistUploadedFiles(referenceFiles, transaction, {
          mediaTypeOverride: "REFERENCE_DOCUMENT",
        })
      : [];
    const allSavedFiles = [...savedFiles, ...savedReferenceFiles];

    const recordingCandidate = savedFiles.find(
      (item) => item.mediaType === "RECORDING"
    );

    const now = nowUtc();
    const schedule = await EventSchedule.create(
      {
        schedule_id: uuidv4(),
        event_id: eventId,
        topic,
        title: topic,
        presenter,
        start_date: start,
        end_date: end,
        check_in_start: start,
        check_in_end: end,
        status: "COMPLETED",
        closure_status: "CLOSED",
        closed_at: now,
        closed_by: null,
        recording_attachment_id:
          recordingCandidate?.attachment.attachment_id || null,
        allow_late_check_in: false,
        late_after_minutes: 15,
        submitter_name: submitterName,
        registration_source: "PUBLIC_PAST",
        publication_status: "DRAFT",
        published_at: null,
        published_by: null,
        created_at: now,
        updated_at: now,
      },
      { transaction }
    );

    for (const item of allSavedFiles) {
      await EventClosureMedia.create(
        {
          event_closure_media_id: uuidv4(),
          schedule_id: schedule.schedule_id,
          structure_id: rootStructure.structure_id,
          media_type: item.mediaType,
          attachment_id: item.attachment.attachment_id,
          uploaded_by: null,
          created_at: now,
        },
        { transaction }
      );
    }

    await syncRecordingAttachmentId(schedule, transaction);
    await transaction.commit();

    return {
      schedule_id: schedule.schedule_id,
      event_id: eventId,
      topic,
      presenter,
      submitter_name: submitterName,
      start_date: schedule.start_date,
      end_date: schedule.end_date,
      publication_status: "DRAFT",
      attachments_count: allSavedFiles.length,
      reference_documents_count: savedReferenceFiles.length,
    };
  } catch (error) {
    await transaction.rollback();
    cleanupTempFiles(files);
    cleanupTempFiles(referenceFiles);
    throw error;
  }
}

function formatAdminAttachment(attachment) {
  if (!attachment) return null;
  const plain = attachment.get ? attachment.get({ plain: true }) : attachment;
  const filePath = String(plain.file_path || "").replace(/\\/g, "/");
  return {
    attachment_id: plain.attachment_id,
    file_name: plain.file_name,
    file_path: filePath,
    url: buildPublicFileUrl(filePath),
  };
}

function formatPastPortalSubmission(schedule) {
  const plain = schedule.get ? schedule.get({ plain: true }) : schedule;
  const mediaRows = plain.closureMedia || [];
  const attachments = mediaRows
    .map((row) => {
      const item = row.get ? row.get({ plain: true }) : row;
      return {
        media_type: item.media_type,
        attachment: formatAdminAttachment(item.attachment),
      };
    })
    .filter((item) => item.attachment);

  const recording =
    formatAdminAttachment(plain.recordingAttachment) ||
    attachments.find((item) => item.media_type === "RECORDING")?.attachment ||
    null;

  const recordings = attachments
    .filter((item) => item.media_type === "RECORDING")
    .map((item) => item.attachment);

  const photos = attachments
    .filter((item) => item.media_type === "SESSION_PHOTO")
    .map((item) => item.attachment);

  const reference_documents = attachments
    .filter((item) => item.media_type === "REFERENCE_DOCUMENT")
    .map((item) => item.attachment);

  return {
    schedule_id: plain.schedule_id,
    event_id: plain.event_id,
    event_title: plain.event?.title || null,
    topic: plain.topic || plain.title || null,
    presenter: plain.presenter || "",
    submitter_name: plain.submitter_name || null,
    start_date: plain.start_date,
    end_date: plain.end_date,
    status: plain.status,
    closure_status: plain.closure_status,
    publication_status: plain.publication_status || "PUBLISHED",
    published_at: plain.published_at || null,
    created_at: plain.created_at,
    attachments_count: attachments.length,
    recording,
    recordings,
    photos,
    reference_documents,
  };
}

/**
 * @param {{ page?: number, limit?: number, offset?: number, search?: string, event_id?: string }} params
 */
async function listPastPortalSubmissions(params = {}) {
  const { page, limit, offset } = parsePagination(params, { defaultLimit: 20 });
  const baseWhere = { registration_source: "PUBLIC_PAST" };

  if (params.event_id) {
    baseWhere.event_id = String(params.event_id).trim();
  }

  if (params.publication_status) {
    baseWhere.publication_status = String(params.publication_status).trim();
  }

  const searchWhere = buildSearchCondition(
    params.search,
    ["topic", "presenter", "submitter_name"],
    Op
  );

  const where = mergeWhere(baseWhere, searchWhere);

  const { rows, count } = await EventSchedule.findAndCountAll({
    where,
    include: [
      {
        model: Event,
        as: "event",
        attributes: ["event_id", "title"],
      },
      {
        model: EventClosureMedia,
        as: "closureMedia",
        required: false,
        include: [
          {
            model: Attachment,
            as: "attachment",
            attributes: ["attachment_id", "file_name", "file_path"],
          },
        ],
      },
      {
        model: Attachment,
        as: "recordingAttachment",
        attributes: ["attachment_id", "file_name", "file_path"],
        required: false,
      },
    ],
    order: [["created_at", "DESC"]],
    limit,
    offset,
    distinct: true,
  });

  return {
    data: rows.map(formatPastPortalSubmission),
    meta: buildMeta(count, page, limit),
  };
}

/**
 * @param {string} scheduleId
 * @param {{
 *   event_id: string;
 *   topic: string;
 *   presenter: string;
 *   session_date: string;
 *   start_time: string;
 *   end_time: string;
 *   submitter_name: string;
 *   files?: import('multer').File[];
 *   remove_attachment_ids?: string[]|string;
 * }} input
 */
async function updatePastPortalSubmission(scheduleId, input) {
  const files = input.files || [];
  const referenceFiles = input.reference_files || [];
  const removeIds = parseRemoveAttachmentIds(input.remove_attachment_ids);
  const validated = validatePastRegistrationFields(input);

  const isRequiredMediaType = (mediaType) =>
    mediaType === "RECORDING" || mediaType === "SESSION_PHOTO";

  const transaction = await sequelize.transaction();

  try {
    const schedule = await loadPastPortalSchedule(scheduleId, transaction);

    const event = await Event.findByPk(validated.eventId, { transaction });
    if (!event || !event.is_active) {
      throw buildServiceError("Selected event was not found or is inactive.", 404);
    }

    await assertMaxOneSessionPerDay(
      validated.eventId,
      validated.start,
      transaction,
      schedule.schedule_id
    );

    const existingMedia = schedule.closureMedia || [];
    const removableMedia = existingMedia.filter((row) =>
      removeIds.includes(String(row.attachment_id))
    );

    if (removableMedia.length !== removeIds.length) {
      throw buildServiceError(
        "One or more attachments could not be found on this submission.",
        400
      );
    }

    const remainingRequiredMedia =
      existingMedia.filter((row) => isRequiredMediaType(row.media_type)).length -
      removableMedia.filter((row) => isRequiredMediaType(row.media_type)).length +
      files.length;
    if (remainingRequiredMedia < 1) {
      throw buildServiceError(
        "At least one image or video attachment must remain after the update."
      );
    }

    for (const mediaRow of removableMedia) {
      await mediaRow.destroy({ transaction });
      await deleteAttachmentFiles(mediaRow.attachment, transaction);
    }

    const rootStructure = await getRootStructure(transaction);
    const savedFiles = files.length
      ? await persistUploadedFiles(files, transaction)
      : [];
    const savedReferenceFiles = referenceFiles.length
      ? await persistUploadedFiles(referenceFiles, transaction, {
          mediaTypeOverride: "REFERENCE_DOCUMENT",
        })
      : [];
    const allSavedFiles = [...savedFiles, ...savedReferenceFiles];

    const now = nowUtc();
    await schedule.update(
      {
        event_id: validated.eventId,
        topic: validated.topic,
        title: validated.topic,
        presenter: validated.presenter,
        start_date: validated.start,
        end_date: validated.end,
        check_in_start: validated.start,
        check_in_end: validated.end,
        submitter_name: validated.submitterName,
        status: "COMPLETED",
        closure_status: "CLOSED",
        closed_at: schedule.closed_at || now,
        updated_at: now,
      },
      { transaction }
    );

    for (const item of allSavedFiles) {
      await EventClosureMedia.create(
        {
          event_closure_media_id: uuidv4(),
          schedule_id: schedule.schedule_id,
          structure_id: rootStructure.structure_id,
          media_type: item.mediaType,
          attachment_id: item.attachment.attachment_id,
          uploaded_by: null,
          created_at: now,
        },
        { transaction }
      );
    }

    await syncRecordingAttachmentId(schedule, transaction);
    await transaction.commit();

    const updated = await loadPastPortalSchedule(scheduleId);
    return formatPastPortalSubmission(updated);
  } catch (error) {
    await transaction.rollback();
    cleanupTempFiles(files);
    cleanupTempFiles(referenceFiles);
    throw error;
  }
}

async function publishPastPortalSubmission(scheduleId, userId) {
  await loadPastPortalSchedule(scheduleId);
  await publishSchedule(scheduleId, userId);
  const updated = await loadPastPortalSchedule(scheduleId);
  return formatPastPortalSubmission(updated);
}

async function unpublishPastPortalSubmission(scheduleId) {
  await loadPastPortalSchedule(scheduleId);
  await unpublishSchedule(scheduleId);
  const updated = await loadPastPortalSchedule(scheduleId);
  return formatPastPortalSubmission(updated);
}

async function deletePastPortalSubmission(scheduleId) {
  const transaction = await sequelize.transaction();

  try {
    const schedule = await loadPastPortalSchedule(scheduleId, transaction);
    const attachmentIds = new Set();

    if (schedule.recording_attachment_id) {
      attachmentIds.add(schedule.recording_attachment_id);
    }

    for (const mediaRow of schedule.closureMedia || []) {
      if (mediaRow.attachment_id) {
        attachmentIds.add(mediaRow.attachment_id);
      }
    }

    await EventClosureMedia.destroy({
      where: { schedule_id: schedule.schedule_id },
      transaction,
    });

    await schedule.destroy({ transaction });

    for (const attachmentId of attachmentIds) {
      const attachment = await Attachment.findByPk(attachmentId, { transaction });
      await deleteAttachmentFiles(attachment, transaction);
    }

    await transaction.commit();
    return { schedule_id: scheduleId };
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
}

module.exports = {
  listActiveEventsForRegistration,
  listActiveEventsForAdmin,
  submitPastEventRegistration,
  updatePastPortalSubmission,
  deletePastPortalSubmission,
  assertMaxOneSessionPerDay,
  getRootStructure,
  cleanupTempFiles,
  listPastPortalSubmissions,
  publishPastPortalSubmission,
  unpublishPastPortalSubmission,
  validatePastRegistrationFields,
};
