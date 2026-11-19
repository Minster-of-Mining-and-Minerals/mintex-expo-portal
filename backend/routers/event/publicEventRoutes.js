"use strict";

const express = require("express");
const router = express.Router();
const controller = require("../../controllers/event/publicEventController");

// Public endpoints - No authentication required
router.get("/overview", controller.getPublicEventOverview);
router.get("/days", controller.getPublicEventDays);
router.get("/schedules", controller.getPublicDailySchedule);
router.get("/speakers", controller.getPublicSpeakers);
router.get("/speakers/:slug", controller.getPublicSpeakerBySlug);
router.get("/exhibitors", controller.getPublicExhibitors);
router.get("/exhibitors/:slug", controller.getPublicExhibitorBySlug);
router.get("/floor-plan", controller.getPublicFloorPlan);

module.exports = router;

