"use strict";

const express = require("express");
const router = express.Router();
const mobileController = require("../../controllers/mobile/mobileEventController");
const attendeeCheckInController = require("../../controllers/event/attendeeCheckInController");
const { authenticateToken } = require("../../middlewares/authMiddleware");
const rateLimiter = require("../../middlewares/rateLimiter");

const mobileRateLimiter = rateLimiter({
  windowMs: 60 * 1000,
  max: 60,
  message: "Too many mobile requests, please try again shortly.",
});

// Public mobile data endpoints
router.get("/events/current", mobileController.getCurrentEvent);
router.get("/sessions", mobileController.getSessions);
router.get("/speakers", mobileController.getSpeakers);
router.get("/exhibitors", mobileController.getExhibitors);
router.get("/pass/:tokenOrRef", mobileRateLimiter, attendeeCheckInController.getPassByTokenOrRef);

// Mobile staff check-in (requires auth)
router.post("/check-in/scan", authenticateToken, attendeeCheckInController.recordCheckIn);

module.exports = router;

