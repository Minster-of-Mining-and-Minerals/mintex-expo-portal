"use strict";

const express = require("express");
const router = express.Router();
const controller = require("../../controllers/event/eventFeedbackController");
const { authenticateToken, checkPermission } = require("../../middlewares/authMiddleware");

// Public feedback submission
router.post("/public/submit", controller.submitFeedback);

// Authenticated feedback management and executive post-event reports
router.use(authenticateToken);

router.get("/", checkPermission("ATTENDANCE", "ANALYTICS"), controller.listFeedbacks);
router.get("/stats", checkPermission("ATTENDANCE", "ANALYTICS"), controller.getFeedbackStats);
router.get("/post-event-reports/executive", checkPermission("ATTENDANCE", "ANALYTICS"), controller.getExecutiveReport);
router.get("/post-event-reports/csv", checkPermission("ATTENDANCE", "ANALYTICS"), controller.exportExecutiveReportCsv);

module.exports = router;
