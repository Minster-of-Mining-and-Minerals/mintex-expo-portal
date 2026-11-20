"use strict";

const express = require("express");
const router = express.Router();
const attendeeCheckInController = require("../../controllers/event/attendeeCheckInController");
const authMiddleware = require("../../middlewares/authMiddleware");
const checkPermission = require("../../middlewares/checkPermission");
const rateLimiter = require("../../middlewares/rateLimiter");

const passRateLimiter = rateLimiter({
  windowMs: 60 * 1000,
  max: 60,
  message: "Too many pass lookup requests, please try again shortly.",
});

// Public pass lookup by token (rate-limited)
router.get("/pass/:tokenOrRef", passRateLimiter, attendeeCheckInController.getPassByTokenOrRef);

// Authenticated staff check-in and attendee management
router.use(authMiddleware);

router.post("/issue-pass", checkPermission("ATTENDANCE:CHECK_IN"), attendeeCheckInController.getOrCreateEventPass);
router.post("/scan-check-in", checkPermission("ATTENDANCE:SCAN"), attendeeCheckInController.recordCheckIn);
router.post("/revoke-pass", checkPermission("ATTENDANCE:CHECK_IN"), attendeeCheckInController.revokeEventPass);
router.get("/passes", checkPermission("ATTENDANCE:CHECK_IN"), attendeeCheckInController.listEventPasses);
router.get("/logs", checkPermission("ATTENDANCE:ANALYTICS"), attendeeCheckInController.listCheckInLogs);
router.get("/stats", checkPermission("ATTENDANCE:ANALYTICS"), attendeeCheckInController.getAttendanceStats);

module.exports = router;

