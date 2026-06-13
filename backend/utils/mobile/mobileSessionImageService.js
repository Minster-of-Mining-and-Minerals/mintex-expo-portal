"use strict";

const path = require("path");
const fs = require("fs");
const { v4: uuidv4 } = require("uuid");
const {
  EventSchedule,
  EventClosureMedia,
  Attachment,
  sequelize,
} = require("../../models");
const { isApkAdmin, isApkEventManager } = require("./mobileRoles");
const { canViewBranch } = require("./mobileAttendanceService");
const {
  syncSessionClosureStatus,
  getRequiredStructureIds,
} = require("../../services/sessionClosureService");

function buildMobilePublicFileUrl(filePath) {
  if (!filePath) return "";
  const normalized = String(filePath).replace(/\\/g, "/");
  if (/^https?:\/\//i.test(normalized)) {
    try {
      return new URL(normalized).pathname;
    } catch {
      return normalized;
    }
  }
  return normalized.startsWith("/") ? normalized : `/${normalized}`;
}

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

function formatMobileSessionImage(row) {
  const plain = row.get ? row.get({ plain: true }) : row;
  const attachment = plain.attachment;

  return {
    id: plain.event_closure_media_id,
    sessionId: plain.schedule_id,
    branchId: plain.structure_id,
    uploadedByUserId: plain.uploaded_by,
    uri: buildMobilePublicFileUrl(attachment?.file_path),
    createdAt: plain.created_at
      ? new Date(plain.created_at).toISOString()
      : new Date().toISOString(),
  };
}

async function assertCanViewBranchImages(user, branchId) {
  if (!canViewBranch(user, branchId) && !isApkAdmin(user.apk_role)) {
    const err = new Error("You can only view images for your own branch.");
    err.status = 403;
    err.code = "forbidden";
    throw err;
  }
}

async function listSessionImagesForBranch(sessionId, branchId) {
  const rows = await EventClosureMedia.findAll({
    where: {
      schedule_id: sessionId,
      structure_id: branchId,
      media_type: "SESSION_PHOTO",
    },
    include: [
      {
        model: Attachment,
        as: "attachment",
        attributes: ["attachment_id", "file_name", "file_path"],
      },
    ],
    order: [["created_at", "DESC"]],
  });

  return rows.map(formatMobileSessionImage);
}

async function uploadSessionImageForBranch({
  sessionId,
  branchId,
  userId,
  file,
}) {
  const t = await sequelize.transaction();
  try {
    const schedule = await EventSchedule.findByPk(sessionId, { transaction: t });
    if (!schedule) {
      const err = new Error("Session not found.");
      err.status = 404;
      err.code = "not_found";
      throw err;
    }

    if (schedule.closure_status === "CLOSED") {
      const err = new Error("Cannot upload photos for a closed session.");
      err.status = 400;
      err.code = "session_closed";
      throw err;
    }

    await syncSessionClosureStatus(sessionId, t);
    await schedule.reload({ transaction: t });

    if (schedule.closure_status !== "PENDING_CLOSURE") {
      const err = new Error(
        "Session is not in the closure phase. Complete the schedule first."
      );
      err.status = 400;
      err.code = "closure_not_open";
      throw err;
    }

    const requiredIds = await getRequiredStructureIds(sessionId, t);
    if (!requiredIds.includes(branchId)) {
      const err = new Error(
        "This branch is not required to submit closure photos."
      );
      err.status = 400;
      err.code = "validation_error";
      throw err;
    }

    const uploadDir = path.join("uploads", "attachments");
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    const destPath = path.join(uploadDir, file.filename);
    fs.copyFileSync(file.path, destPath);
    try {
      fs.unlinkSync(file.path);
    } catch {
      /* temp file may already be gone */
    }

    const attachment = await Attachment.create(
      {
        attachment_id: uuidv4(),
        file_name: file.filename,
        file_path: destPath.replace(/\\/g, "/"),
        uploaded_by: userId,
        created_at: new Date(),
      },
      { transaction: t }
    );

    const media = await EventClosureMedia.create(
      {
        event_closure_media_id: uuidv4(),
        schedule_id: sessionId,
        structure_id: branchId,
        media_type: "SESSION_PHOTO",
        attachment_id: attachment.attachment_id,
        uploaded_by: userId,
        created_at: new Date(),
      },
      { transaction: t }
    );

    await t.commit();

    const withAttachment = await EventClosureMedia.findByPk(
      media.event_closure_media_id,
      {
        include: [
          {
            model: Attachment,
            as: "attachment",
            attributes: ["attachment_id", "file_name", "file_path"],
          },
        ],
      }
    );

    return formatMobileSessionImage(withAttachment);
  } catch (error) {
    if (!t.finished) await t.rollback();
    throw error;
  }
}

async function deleteSessionImage(mediaId, user) {
  const row = await EventClosureMedia.findByPk(mediaId, {
    include: [
      {
        model: Attachment,
        as: "attachment",
        attributes: ["attachment_id", "file_name", "file_path"],
      },
    ],
  });

  if (!row || row.media_type !== "SESSION_PHOTO") {
    const err = new Error("Image not found.");
    err.status = 404;
    err.code = "not_found";
    throw err;
  }

  const schedule = await EventSchedule.findByPk(row.schedule_id);
  if (!schedule) {
    const err = new Error("Session not found.");
    err.status = 404;
    err.code = "not_found";
    throw err;
  }

  if (schedule.closure_status === "CLOSED") {
    const err = new Error("Cannot delete photos for a closed session.");
    err.status = 400;
    err.code = "session_closed";
    throw err;
  }

  const isOwner = row.uploaded_by === user.user_id;
  const isBranchManager =
    isApkEventManager(user.apk_role) &&
    user.structure_id &&
    user.structure_id === row.structure_id;

  if (!isApkAdmin(user.apk_role) && !isOwner && !isBranchManager) {
    const err = new Error("You cannot delete this image.");
    err.status = 403;
    err.code = "forbidden";
    throw err;
  }

  if (
    row.structure_id &&
    !canViewBranch(user, row.structure_id) &&
    !isApkAdmin(user.apk_role)
  ) {
    const err = new Error("You cannot delete images for this branch.");
    err.status = 403;
    err.code = "forbidden";
    throw err;
  }

  const t = await sequelize.transaction();
  try {
    const attachment = row.attachment;
    await row.destroy({ transaction: t });
    if (attachment) {
      await attachment.destroy({ transaction: t });
      const filePath = attachment.file_path;
      if (filePath && fs.existsSync(filePath)) {
        try {
          fs.unlinkSync(filePath);
        } catch {
          /* ignore missing file */
        }
      }
    }
    await t.commit();
  } catch (error) {
    if (!t.finished) await t.rollback();
    throw error;
  }
}

module.exports = {
  listSessionImagesForBranch,
  uploadSessionImageForBranch,
  deleteSessionImage,
  buildPublicFileUrl,
};
