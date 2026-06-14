"use strict";

const {
  listPublicEventsWithSessions,
} = require("../../services/publicEventPortalService");

/**
 * GET /api/public/events
 * Public catalog of events and sessions (all statuses). Closed sessions include attachments.
 */
const getPublicEventsCatalog = async (req, res) => {
  try {
    const data = await listPublicEventsWithSessions();
    return res.status(200).json({
      success: true,
      message: "Public events catalog fetched successfully",
      data,
    });
  } catch (error) {
    console.error("Error fetching public events catalog:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch public events catalog",
      error: error.message,
    });
  }
};

module.exports = {
  getPublicEventsCatalog,
};
