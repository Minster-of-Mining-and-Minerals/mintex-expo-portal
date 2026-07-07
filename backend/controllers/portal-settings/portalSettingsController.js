"use strict";

const {
  getPortalSettings,
  updatePortalSettings,
} = require("../../services/portalSettingsService");

const getSettings = async (_req, res) => {
  try {
    const settings = await getPortalSettings();
    return res.status(200).json({ success: true, data: settings });
  } catch (error) {
    console.error("getPortalSettings error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not load portal settings",
    });
  }
};

const getPublicSettings = async (_req, res) => {
  try {
    const settings = await getPortalSettings();
    return res.status(200).json({
      success: true,
      data: {
        past_event_registration_enabled: settings.past_event_registration_enabled,
      },
    });
  } catch (error) {
    console.error("getPublicPortalSettings error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not load portal settings",
    });
  }
};

const updateSettings = async (req, res) => {
  try {
    const body = req.body || {};

    if (body.past_event_registration_enabled === undefined) {
      return res.status(400).json({
        success: false,
        message: "past_event_registration_enabled is required",
      });
    }

    const updated = await updatePortalSettings({
      past_event_registration_enabled: Boolean(
        body.past_event_registration_enabled
      ),
    });

    return res.status(200).json({
      success: true,
      message: "Portal settings updated",
      data: updated,
    });
  } catch (error) {
    console.error("updatePortalSettings error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not update portal settings",
    });
  }
};

module.exports = {
  getSettings,
  getPublicSettings,
  updateSettings,
};
