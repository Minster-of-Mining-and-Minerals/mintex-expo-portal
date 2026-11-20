"use strict";

const express = require("express");
const router = express.Router();
const analyticsController = require("../../controllers/event/eventAnalyticsController");
const { authenticateToken, checkPermission } = require("../../middlewares/authMiddleware");

router.use(authenticateToken);

router.get("/unified", checkPermission("EVENT_ANALYTICS", "VIEW"), analyticsController.getUnifiedEventAnalytics);
router.get("/export.csv", checkPermission("EVENT_ANALYTICS", "EXPORT"), analyticsController.exportAnalyticsCsv);

module.exports = router;
