"use strict";

const express = require("express");
const router = express.Router();
const b2bController = require("../../controllers/event/b2bMatchmakingController");
const { authenticateToken, checkPermission } = require("../../middlewares/authMiddleware");

// Public / Semi-public listing of participating companies for B2B
router.get("/companies", b2bController.listEligibleB2BCompanies);

// Authenticated meeting management
router.use(authenticateToken);

router.post("/request", checkPermission("B2B_MEETINGS", "WRITE"), b2bController.requestMeeting);
router.patch("/:id/status", checkPermission("B2B_MEETINGS", "WRITE"), b2bController.updateMeetingStatus);
router.get("/meetings", checkPermission("B2B_MEETINGS", "READ"), b2bController.listMeetings);
router.get("/analytics", checkPermission("B2B_MEETINGS", "READ"), b2bController.getB2BAnalytics);

module.exports = router;
