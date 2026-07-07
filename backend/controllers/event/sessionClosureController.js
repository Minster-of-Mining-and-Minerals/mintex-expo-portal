const { v4: uuidv4, validate: isUuid } = require("uuid");
const {
  Event,
  EventSchedule,
  EventClosureMedia,
  Attachment,
  sequelize,
} = require("../../models");
const {
  buildClosurePayload,
  getClosureValidation,
  getRequiredStructureIds,
  syncSessionClosureStatus,
} = require("../../services/sessionClosureService");

function userHasPermission(req, resource, action) {
  const key = `${resource.toLowerCase()}:${action.toLowerCase()}`;
  return req.user?.permissions?.includes(key);
}

async function loadScheduleWithEvent(scheduleId, transaction) {
  return EventSchedule.findByPk(scheduleId, {
    include: [
      {
        model: Event,
        as: "event",
        attributes: ["event_id", "created_by", "structure_id", "title"],
      },
    ],
    transaction,
  });
}

/**
 * GET session closure status, requirements, and submissions
 */
const getSessionClosure = async (req, res) => {
  try {
    const { scheduleId } = req.params;

    if (!isUuid(scheduleId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid schedule ID format",
      });
    }

    const canView =
      userHasPermission(req, "session_closure", "access") ||
      userHasPermission(req, "session_closure", "view_submissions");

    if (!canView) {
      return res.status(403).json({
        success: false,
        message:
          "Access denied: session_closure:access or view_submissions required",
      });
    }

    const includeMedia =
      userHasPermission(req, "session_closure", "view_submissions") ||
      userHasPermission(req, "session_closure", "upload_photos") ||
      userHasPermission(req, "session_closure", "upload_recording");

    const payload = await buildClosurePayload(scheduleId, { includeMedia });

    if (!payload) {
      return res.status(404).json({
        success: false,
        message: "Schedule not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Session closure data fetched successfully",
      data: payload,
    });
  } catch (error) {
    console.error("Error fetching session closure:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch session closure data",
      error: error.message,
    });
  }
};

/**
 * POST session recording (event creator only)
 */
const uploadRecording = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { scheduleId } = req.params;
    const { attachment_id } = req.body;

    if (!isUuid(scheduleId)) {
      await t.rollback();
      return res.status(400).json({
        success: false,
        message: "Invalid schedule ID format",
      });
    }

    if (!userHasPermission(req, "session_closure", "upload_recording")) {
      await t.rollback();
      return res.status(403).json({
        success: false,
        message: "Access denied: session_closure:upload_recording required",
      });
    }

    const schedule = await loadScheduleWithEvent(scheduleId, t);
    if (!schedule) {
      await t.rollback();
      return res.status(404).json({
        success: false,
        message: "Schedule not found",
      });
    }

    if (schedule.event?.created_by !== req.user.user_id) {
      await t.rollback();
      return res.status(403).json({
        success: false,
        message: "Only the event creator may upload the session recording",
      });
    }

    if (schedule.closure_status === "CLOSED") {
      await t.rollback();
      return res.status(400).json({
        success: false,
        message: "Cannot upload recording for a closed session",
      });
    }

    await syncSessionClosureStatus(scheduleId, t);
    await schedule.reload({ transaction: t });

    if (schedule.closure_status !== "PENDING_CLOSURE") {
      await t.rollback();
      return res.status(400).json({
        success: false,
        message:
          "Session is not in the closure phase. Complete the schedule first.",
      });
    }

    if (!attachment_id || !isUuid(attachment_id)) {
      await t.rollback();
      return res.status(400).json({
        success: false,
        message: "Valid attachment_id is required",
      });
    }

    const attachment = await Attachment.findByPk(attachment_id, {
      transaction: t,
    });
    if (!attachment) {
      await t.rollback();
      return res.status(404).json({
        success: false,
        message: "Attachment not found",
      });
    }

    await EventClosureMedia.destroy({
      where: { schedule_id: scheduleId, media_type: "RECORDING" },
      transaction: t,
    });

    await EventClosureMedia.create(
      {
        event_closure_media_id: uuidv4(),
        schedule_id: scheduleId,
        structure_id: null,
        media_type: "RECORDING",
        attachment_id,
        uploaded_by: req.user.user_id,
        created_at: new Date(),
      },
      { transaction: t }
    );

    await schedule.update(
      {
        recording_attachment_id: attachment_id,
        updated_at: new Date(),
      },
      { transaction: t }
    );

    await t.commit();

    const data = await buildClosurePayload(scheduleId, { includeMedia: true });

    return res.status(200).json({
      success: true,
      message: "Session recording uploaded successfully",
      data,
    });
  } catch (error) {
    if (!t.finished) await t.rollback();
    console.error("Error uploading session recording:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to upload session recording",
      error: error.message,
    });
  }
};

/**
 * POST session photos for a structure
 */
const uploadStructurePhotos = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { scheduleId } = req.params;
    const { structure_id, attachment_ids } = req.body;

    if (!isUuid(scheduleId)) {
      await t.rollback();
      return res.status(400).json({
        success: false,
        message: "Invalid schedule ID format",
      });
    }

    if (!userHasPermission(req, "session_closure", "upload_photos")) {
      await t.rollback();
      return res.status(403).json({
        success: false,
        message: "Access denied: session_closure:upload_photos required",
      });
    }

    const schedule = await loadScheduleWithEvent(scheduleId, t);
    if (!schedule) {
      await t.rollback();
      return res.status(404).json({
        success: false,
        message: "Schedule not found",
      });
    }

    if (schedule.closure_status === "CLOSED") {
      await t.rollback();
      return res.status(400).json({
        success: false,
        message: "Cannot upload photos for a closed session",
      });
    }

    await syncSessionClosureStatus(scheduleId, t);
    await schedule.reload({ transaction: t });

    if (schedule.closure_status !== "PENDING_CLOSURE") {
      await t.rollback();
      return res.status(400).json({
        success: false,
        message:
          "Session is not in the closure phase. Complete the schedule first.",
      });
    }

    if (!structure_id || !isUuid(structure_id)) {
      await t.rollback();
      return res.status(400).json({
        success: false,
        message: "Valid structure_id is required",
      });
    }

    const userStructureId = req.user.structure_id;
    if (!userStructureId || userStructureId !== structure_id) {
      await t.rollback();
      return res.status(403).json({
        success: false,
        message: "You may only upload session photos for your own structure",
      });
    }

    const requiredIds = await getRequiredStructureIds(scheduleId, t);
    if (!requiredIds.includes(structure_id)) {
      await t.rollback();
      return res.status(400).json({
        success: false,
        message: "This structure is not required to submit closure photos",
      });
    }

    if (!Array.isArray(attachment_ids) || attachment_ids.length === 0) {
      await t.rollback();
      return res.status(400).json({
        success: false,
        message: "At least one attachment_id is required",
      });
    }

    await EventClosureMedia.destroy({
      where: {
        schedule_id: scheduleId,
        structure_id,
        media_type: "SESSION_PHOTO",
      },
      transaction: t,
    });

    for (const attachmentId of attachment_ids) {
      if (!isUuid(attachmentId)) {
        await t.rollback();
        return res.status(400).json({
          success: false,
          message: "Invalid attachment_id in list",
        });
      }

      const attachment = await Attachment.findByPk(attachmentId, {
        transaction: t,
      });
      if (!attachment) {
        await t.rollback();
        return res.status(404).json({
          success: false,
          message: `Attachment ${attachmentId} not found`,
        });
      }

      await EventClosureMedia.create(
        {
          event_closure_media_id: uuidv4(),
          schedule_id: scheduleId,
          structure_id,
          media_type: "SESSION_PHOTO",
          attachment_id: attachmentId,
          uploaded_by: req.user.user_id,
          created_at: new Date(),
        },
        { transaction: t }
      );
    }

    await t.commit();

    const data = await buildClosurePayload(scheduleId, { includeMedia: true });

    return res.status(200).json({
      success: true,
      message: "Session photos uploaded successfully",
      data,
    });
  } catch (error) {
    if (!t.finished) await t.rollback();
    console.error("Error uploading session photos:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to upload session photos",
      error: error.message,
    });
  }
};

/**
 * POST optional reference documents (PPT, PDF, etc.) for a session
 */
const uploadReferenceDocuments = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { scheduleId } = req.params;
    const { attachment_ids } = req.body;

    if (!isUuid(scheduleId)) {
      await t.rollback();
      return res.status(400).json({
        success: false,
        message: "Invalid schedule ID format",
      });
    }

    if (!userHasPermission(req, "session_closure", "upload_recording")) {
      await t.rollback();
      return res.status(403).json({
        success: false,
        message: "Access denied: session_closure:upload_recording required",
      });
    }

    const schedule = await loadScheduleWithEvent(scheduleId, t);
    if (!schedule) {
      await t.rollback();
      return res.status(404).json({
        success: false,
        message: "Schedule not found",
      });
    }

    if (schedule.closure_status === "CLOSED") {
      await t.rollback();
      return res.status(400).json({
        success: false,
        message: "Cannot upload reference documents for a closed session",
      });
    }

    await syncSessionClosureStatus(scheduleId, t);
    await schedule.reload({ transaction: t });

    if (schedule.closure_status !== "PENDING_CLOSURE") {
      await t.rollback();
      return res.status(400).json({
        success: false,
        message:
          "Session is not in the closure phase. Complete the schedule first.",
      });
    }

    const ids = Array.isArray(attachment_ids)
      ? attachment_ids.map(String)
      : [];
    if (!ids.length) {
      await t.rollback();
      return res.status(400).json({
        success: false,
        message: "At least one attachment_id is required",
      });
    }

    for (const attachmentId of ids) {
      if (!isUuid(attachmentId)) {
        await t.rollback();
        return res.status(400).json({
          success: false,
          message: "Each attachment_id must be a valid UUID",
        });
      }

      const attachment = await Attachment.findByPk(attachmentId, {
        transaction: t,
      });
      if (!attachment) {
        await t.rollback();
        return res.status(404).json({
          success: false,
          message: `Attachment not found: ${attachmentId}`,
        });
      }

      await EventClosureMedia.create(
        {
          event_closure_media_id: uuidv4(),
          schedule_id: scheduleId,
          structure_id: null,
          media_type: "REFERENCE_DOCUMENT",
          attachment_id: attachmentId,
          uploaded_by: req.user.user_id,
          created_at: new Date(),
        },
        { transaction: t }
      );
    }

    await t.commit();

    const data = await buildClosurePayload(scheduleId, { includeMedia: true });

    return res.status(200).json({
      success: true,
      message: "Reference documents uploaded successfully",
      data,
    });
  } catch (error) {
    if (!t.finished) await t.rollback();
    console.error("Error uploading reference documents:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to upload reference documents",
      error: error.message,
    });
  }
};

/**
 * POST finalize / close session (event creator only)
 */
const finalizeSessionClosure = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { scheduleId } = req.params;

    if (!isUuid(scheduleId)) {
      await t.rollback();
      return res.status(400).json({
        success: false,
        message: "Invalid schedule ID format",
      });
    }

    if (!userHasPermission(req, "session_closure", "close")) {
      await t.rollback();
      return res.status(403).json({
        success: false,
        message: "Access denied: session_closure:close required",
      });
    }

    const schedule = await loadScheduleWithEvent(scheduleId, t);
    if (!schedule) {
      await t.rollback();
      return res.status(404).json({
        success: false,
        message: "Schedule not found",
      });
    }

    if (schedule.event?.created_by !== req.user.user_id) {
      await t.rollback();
      return res.status(403).json({
        success: false,
        message: "Only the event creator may officially close this session",
      });
    }

    await syncSessionClosureStatus(scheduleId, t);
    await schedule.reload({ transaction: t });

    const validation = await getClosureValidation(scheduleId, t);
    if (!validation.valid) {
      await t.rollback();
      return res.status(400).json({
        success: false,
        message:
          "Cannot close session until all closure requirements are met",
        errors: validation.errors,
      });
    }

    await schedule.update(
      {
        closure_status: "CLOSED",
        closed_at: new Date(),
        closed_by: req.user.user_id,
        updated_at: new Date(),
      },
      { transaction: t }
    );

    await t.commit();

    const data = await buildClosurePayload(scheduleId, { includeMedia: true });

    return res.status(200).json({
      success: true,
      message: "Session closed successfully",
      data,
    });
  } catch (error) {
    if (!t.finished) await t.rollback();
    console.error("Error finalizing session closure:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to close session",
      error: error.message,
    });
  }
};

module.exports = {
  getSessionClosure,
  uploadRecording,
  uploadStructurePhotos,
  uploadReferenceDocuments,
  finalizeSessionClosure,
};
