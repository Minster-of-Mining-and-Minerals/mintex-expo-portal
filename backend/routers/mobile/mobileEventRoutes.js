"use strict";

const express = require("express");
const router = express.Router();
const mobileController = require("../../controllers/mobile/mobileEventController");
const attendeeCheckInController = require("../../controllers/event/attendeeCheckInController");
const authMiddleware = require("../../middlewares/authMiddleware");

// Public mobile data endpoints
router.get("/events/current", mobileController.getCurrentEvent);
router.get("/sessions", mobileController.getSessions);
router.get("/speakers", mobileController.getSpeakers);
router.get("/exhibitors", mobileController.getExhibitors);
router.get("/pass/:tokenOrRef", attendeeCheckInController.getPassByTokenOrRef);

// Mobile staff check-in (requires auth)
router.post("/check-in/scan", authMiddleware, attendeeCheckInController.recordCheckIn);

module.exports = router;

