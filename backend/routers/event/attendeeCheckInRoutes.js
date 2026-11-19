"use strict";

const express = require("express");
const router = express.Router();
const attendeeCheckInController = require("../../controllers/event/attendeeCheckInController");
const authMiddleware = require("../../middlewares/authMiddleware");
const checkPermission = require("../../middlewares/checkPermission");

// Public pass lookup by token
router.get("/pass/:tokenOrRef", attendeeCheckInController.getPassByTokenOrRef);

// Authenticated staff check-in and attendee management
router.use(authMiddleware);

router.post("/issue-pass", checkPermission("ATTENDANCE:CHECK_IN"), attendeeCheckInController.getOrCreateEventPass);
router.post("/scan-check-in", checkPermission("ATTENDANCE:SCAN"), attendeeCheckInController.recordCheckIn);
router.get("/passes", checkPermission("ATTENDANCE:CHECK_IN"), attendeeCheckInController.listEventPasses);
router.get("/logs", checkPermission("ATTENDANCE:ANALYTICS"), attendeeCheckInController.listCheckInLogs);
router.get("/stats", checkPermission("ATTENDANCE:ANALYTICS"), attendeeCheckInController.getAttendanceStats);

module.exports = router;

