"use strict";

const express = require("express");
const router = express.Router();
const controller = require("../../controllers/sponsorship/sponsorshipLevelController");
const { authenticateToken, checkPermission } = require("../../middlewares/authMiddleware");

// All admin routes require authentication
router.use(authenticateToken);

// List sponsorship levels
router.get("/", checkPermission("sponsorship_levels", "view"), controller.listLevels);

// Create sponsorship level
router.post("/", checkPermission("sponsorship_levels", "create"), controller.createLevel);

// Reorder sponsorship levels
router.put("/reorder", checkPermission("sponsorship_levels", "update"), controller.reorderLevels);

// Get single sponsorship level
router.get("/:id", checkPermission("sponsorship_levels", "view"), controller.getLevelById);

// Update sponsorship level
router.put("/:id", checkPermission("sponsorship_levels", "update"), controller.updateLevel);

// Update publication status
router.patch("/:id/status", checkPermission("sponsorship_levels", "update"), controller.updateStatus);

// Duplicate sponsorship level
router.post("/:id/duplicate", checkPermission("sponsorship_levels", "create"), controller.duplicateLevel);

// Delete or archive sponsorship level
router.delete("/:id", checkPermission("sponsorship_levels", "archive"), controller.deleteLevel);

module.exports = router;

