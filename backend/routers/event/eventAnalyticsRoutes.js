"use strict";

const express = require("express");
const router = express.Router();
const analyticsController = require("../../controllers/event/eventAnalyticsController");
const authMiddleware = require("../../middlewares/authMiddleware");
const checkPermission = require("../../middlewares/checkPermission");

router.use(authMiddleware);

router.get("/unified", checkPermission("EVENT_ANALYTICS:VIEW"), analyticsController.getUnifiedEventAnalytics);
router.get("/export.csv", checkPermission("EVENT_ANALYTICS:EXPORT"), analyticsController.exportAnalyticsCsv);

module.exports = router;

