"use strict";

const express = require("express");
const router = express.Router();
const controller = require("../../controllers/registration/registrationSubmissionController");
const { authenticateToken, checkPermission } = require("../../middlewares/authMiddleware");

router.use(authenticateToken);

// List submissions
router.get("/", checkPermission("registrations", "view"), controller.listSubmissions);

// Export submissions
router.get("/export", checkPermission("registrations", "export"), controller.exportSubmissions);

// Download file
router.get("/files/:fileId/download", checkPermission("registrations", "view_files"), controller.downloadFile);

// Get single submission details
router.get("/:id", checkPermission("registrations", "view"), controller.getSubmissionById);

// Update status
router.patch("/:id/status", checkPermission("registrations", "update_status"), controller.updateSubmissionStatus);

module.exports = router;

