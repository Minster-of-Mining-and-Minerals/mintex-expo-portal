"use strict";

const {
  listActiveEventsForRegistration,
  listActiveEventsForAdmin,
  submitPastEventRegistration,
  updatePastPortalSubmission,
  deletePastPortalSubmission,
  cleanupTempFiles,
  listPastPortalSubmissions,
  publishPastPortalSubmission,
  unpublishPastPortalSubmission,
} = require("../../services/pastEventRegistrationService");
const { validate: isUuid } = require("uuid");

function getUploadedMediaFiles(req) {
  if (Array.isArray(req.files)) return req.files;
  return req.files?.files || [];
}

function getUploadedReferenceFiles(req) {
  if (Array.isArray(req.files)) return [];
  return req.files?.reference_files || [];
}

function cleanupUploadedFiles(req) {
  cleanupTempFiles(getUploadedMediaFiles(req));
  cleanupTempFiles(getUploadedReferenceFiles(req));
}

const getConfig = async (_req, res) => {
  try {
    const { getPortalSettings } = require("../../services/portalSettingsService");
    const settings = await getPortalSettings();
    return res.status(200).json({
      success: true,
      data: {
        enabled: settings.past_event_registration_enabled === true,
      },
    });
  } catch (error) {
    console.error("pastEventRegistration getConfig error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not load registration configuration",
    });
  }
};

const listEvents = async (_req, res) => {
  try {
    const events = await listActiveEventsForRegistration();
    return res.status(200).json({ success: true, data: events });
  } catch (error) {
    const status = error.status || 500;
    return res.status(status).json({
      success: false,
      message: error.message || "Could not load events",
    });
  }
};

const submitRegistration = async (req, res) => {
  try {
    const result = await submitPastEventRegistration({
      event_id: req.body?.event_id,
      topic: req.body?.topic,
      presenter: req.body?.presenter,
      session_date: req.body?.session_date,
      start_time: req.body?.start_time,
      end_time: req.body?.end_time,
      submitter_name: req.body?.submitter_name,
      files: getUploadedMediaFiles(req),
      reference_files: getUploadedReferenceFiles(req),
    });

    return res.status(201).json({
      success: true,
      message:
        "Past session submitted successfully. It will appear on browse-events after admin approval.",
      data: result,
    });
  } catch (error) {
    cleanupUploadedFiles(req);

    const status = error.status || 500;
    return res.status(status).json({
      success: false,
      message: error.message || "Could not register past session",
    });
  }
};

const listAdminEvents = async (_req, res) => {
  try {
    const events = await listActiveEventsForAdmin();
    return res.status(200).json({ success: true, data: events });
  } catch (error) {
    const status = error.status || 500;
    return res.status(status).json({
      success: false,
      message: error.message || "Could not load events",
    });
  }
};

const updateSubmission = async (req, res) => {
  try {
    const { scheduleId } = req.params;
    if (!isUuid(scheduleId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid schedule ID format",
      });
    }

    const result = await updatePastPortalSubmission(scheduleId, {
      event_id: req.body?.event_id,
      topic: req.body?.topic,
      presenter: req.body?.presenter,
      session_date: req.body?.session_date,
      start_time: req.body?.start_time,
      end_time: req.body?.end_time,
      submitter_name: req.body?.submitter_name,
      remove_attachment_ids: req.body?.remove_attachment_ids,
      files: getUploadedMediaFiles(req),
      reference_files: getUploadedReferenceFiles(req),
    });

    return res.status(200).json({
      success: true,
      message: "Past portal submission updated successfully",
      data: result,
    });
  } catch (error) {
    cleanupUploadedFiles(req);

    const status = error.status || 500;
    return res.status(status).json({
      success: false,
      message: error.message || "Could not update past portal submission",
    });
  }
};

const deleteSubmission = async (req, res) => {
  try {
    const { scheduleId } = req.params;
    if (!isUuid(scheduleId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid schedule ID format",
      });
    }

    await deletePastPortalSubmission(scheduleId);

    return res.status(200).json({
      success: true,
      message: "Past portal submission deleted successfully",
    });
  } catch (error) {
    const status = error.status || 500;
    return res.status(status).json({
      success: false,
      message: error.message || "Could not delete past portal submission",
    });
  }
};

const publishSubmission = async (req, res) => {
  try {
    const { scheduleId } = req.params;
    if (!isUuid(scheduleId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid schedule ID format",
      });
    }

    const result = await publishPastPortalSubmission(
      scheduleId,
      req.user?.user_id
    );

    return res.status(200).json({
      success: true,
      message: "Submission published to browse-events",
      data: result,
    });
  } catch (error) {
    const status = error.status || 500;
    return res.status(status).json({
      success: false,
      message: error.message || "Could not publish submission",
    });
  }
};

const unpublishSubmission = async (req, res) => {
  try {
    const { scheduleId } = req.params;
    if (!isUuid(scheduleId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid schedule ID format",
      });
    }

    const result = await unpublishPastPortalSubmission(scheduleId);

    return res.status(200).json({
      success: true,
      message: "Submission hidden from browse-events",
      data: result,
    });
  } catch (error) {
    const status = error.status || 500;
    return res.status(status).json({
      success: false,
      message: error.message || "Could not unpublish submission",
    });
  }
};

module.exports = {
  getConfig,
  listEvents,
  listAdminEvents,
  submitRegistration,
  updateSubmission,
  deleteSubmission,
  publishSubmission,
  unpublishSubmission,
  listSubmissions: async (req, res) => {
    try {
      const result = await listPastPortalSubmissions({
        page: req.query.page,
        limit: req.query.limit,
        search: req.query.search,
        event_id: req.query.event_id,
        publication_status: req.query.publication_status,
      });

      return res.status(200).json({
        success: true,
        data: result.data,
        meta: result.meta,
      });
    } catch (error) {
      console.error("listPastPortalSubmissions error:", error);
      return res.status(500).json({
        success: false,
        message: "Could not load past portal submissions",
      });
    }
  },
};
