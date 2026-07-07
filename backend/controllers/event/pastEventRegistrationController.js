"use strict";

const {
  listActiveEventsForRegistration,
  submitPastEventRegistration,
  cleanupTempFiles,
  listPastPortalSubmissions,
} = require("../../services/pastEventRegistrationService");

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
      files: req.files || [],
    });

    return res.status(201).json({
      success: true,
      message: "Past session registered successfully",
      data: result,
    });
  } catch (error) {
    if (req.files?.length) {
      cleanupTempFiles(req.files);
    }

    const status = error.status || 500;
    return res.status(status).json({
      success: false,
      message: error.message || "Could not register past session",
    });
  }
};

module.exports = {
  getConfig,
  listEvents,
  submitRegistration,
  listSubmissions: async (req, res) => {
    try {
      const result = await listPastPortalSubmissions({
        page: req.query.page,
        limit: req.query.limit,
        search: req.query.search,
        event_id: req.query.event_id,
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
