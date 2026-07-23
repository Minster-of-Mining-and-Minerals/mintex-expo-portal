"use strict";

const {
  Event,
  EventSchedule,
  EventClosureMedia,
  Structure,
  Attachment,
} = require("../models");
const { Op } = require("sequelize");
const { resolveScheduleStatus } = require("../utils/scheduleStatus");

function buildPublicFileUrl(filePath) {
  if (!filePath) return "";
  const normalized = String(filePath).replace(/\\/g, "/");
  if (/^https?:\/\//i.test(normalized)) return normalized;
  const base =
    process.env.API_PUBLIC_URL ||
    process.env.BACKEND_PUBLIC_URL ||
    process.env.BASE_URL ||
    process.env.APP_URL ||
    "http://goldenmonday.addisland.gov.et";
  const trimmed = base.replace(/\/+$/, "");
  if (normalized.startsWith("/")) return `${trimmed}${normalized}`;
  return `${trimmed}/${normalized}`;
}

function formatAttachment(attachment) {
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

function resolvePublicDisplayStatus(schedule) {
  const plain = schedule.get ? schedule.get({ plain: true }) : schedule;
  if (plain.status === "CANCELLED") return "cancelled";
  if (plain.closure_status === "CLOSED" || plain.status === "COMPLETED") {
    return "past";
  }
  if (plain.status === "ONGOING") return "live";
  if (plain.status === "UPCOMING") return "upcoming";

  const start = new Date(plain.start_date);
  const end = new Date(plain.end_date);
  const derived = resolveScheduleStatus(start, end);
  if (derived === "ONGOING") return "live";
  if (derived === "UPCOMING") return "upcoming";
  return "past";
}

function formatClosureAttachments(schedule, mediaRows) {
  const plain = schedule.get ? schedule.get({ plain: true }) : schedule;
  if (plain.closure_status !== "CLOSED") return null;

  const recordingFromSchedule = formatAttachment(plain.recordingAttachment);
  const media = (mediaRows || []).map((row) => {
    const item = row.get ? row.get({ plain: true }) : row;
    return {
      media_type: item.media_type,
      structure: item.structure
        ? {
            structure_id: item.structure.structure_id,
            name: item.structure.name,
          }
        : null,
      attachment: formatAttachment(item.attachment),
    };
  });

  const recordingFromMedia = media.find((m) => m.media_type === "RECORDING");
  const recordingsFromMedia = media
    .filter((m) => m.media_type === "RECORDING" && m.attachment)
    .map((m) => m.attachment);

  const photos = media.filter((m) => m.media_type === "SESSION_PHOTO");
  const documents = media.filter((m) => m.media_type === "REFERENCE_DOCUMENT");

  const recording = recordingFromSchedule || recordingFromMedia?.attachment || null;

  const recordings = recordingsFromMedia.length
    ? recordingsFromMedia
    : recording
    ? [recording]
    : [];

  return {
    recording,
    recordings,
    photos: photos
      .filter((p) => p.attachment)
      .map((p) => ({
        structure_name: p.structure?.name || "Session photo",
        attachment: p.attachment,
      })),
    documents: documents
      .filter((d) => d.attachment)
      .map((d) => d.attachment),
  };
}

function formatPublicSession(schedule, mediaByScheduleId) {
  const plain = schedule.get ? schedule.get({ plain: true }) : schedule;
  const mediaRows = mediaByScheduleId.get(plain.schedule_id) || [];

  return {
    schedule_id: plain.schedule_id,
    title: plain.title || plain.topic || null,
    topic: plain.topic || plain.title || null,
    presenter: plain.presenter || "",
    start_date: plain.start_date,
    end_date: plain.end_date,
    status: plain.status,
    closure_status: plain.closure_status,
    closed_at: plain.closed_at || null,
    display_status: resolvePublicDisplayStatus(schedule),
    is_closed: plain.closure_status === "CLOSED",
    attachments: formatClosureAttachments(schedule, mediaRows),
  };
}

async function listPublicEventsWithSessions() {
  const events = await Event.findAll({
    include: [
      {
        model: Structure,
        as: "structure",
        attributes: ["structure_id", "name"],
      },
      {
        model: EventSchedule,
        as: "schedules",
        separate: true,
        where: { publication_status: "PUBLISHED" },
        required: false,
        order: [["start_date", "DESC"]],
        include: [
          {
            model: Attachment,
            as: "recordingAttachment",
            attributes: ["attachment_id", "file_name", "file_path"],
            required: false,
          },
        ],
      },
    ],
    order: [["created_at", "DESC"]],
  });

  const closedScheduleIds = [];
  for (const event of events) {
    for (const schedule of event.schedules || []) {
      const plain = schedule.get({ plain: true });
      if (plain.closure_status === "CLOSED") {
        closedScheduleIds.push(plain.schedule_id);
      }
    }
  }

  const mediaByScheduleId = new Map();
  if (closedScheduleIds.length) {
    const mediaRows = await EventClosureMedia.findAll({
      where: { schedule_id: { [Op.in]: closedScheduleIds } },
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
      ],
      order: [["created_at", "ASC"]],
    });

    for (const row of mediaRows) {
      const scheduleId = row.schedule_id;
      if (!mediaByScheduleId.has(scheduleId)) {
        mediaByScheduleId.set(scheduleId, []);
      }
      mediaByScheduleId.get(scheduleId).push(row);
    }
  }

  return events
    .map((event) => {
      const plain = event.get({ plain: true });
      const schedules = (event.schedules || []).map((schedule) =>
        formatPublicSession(schedule, mediaByScheduleId)
      );

      return {
        event_id: plain.event_id,
        title: plain.title,
        description: plain.description || null,
        is_active: plain.is_active,
        structure: plain.structure
          ? {
              structure_id: plain.structure.structure_id,
              name: plain.structure.name,
            }
          : null,
        schedules,
        session_count: schedules.length,
      };
    })
    .filter((event) => event.session_count > 0);
}

module.exports = {
  listPublicEventsWithSessions,
  buildPublicFileUrl,
  resolvePublicDisplayStatus,
};
