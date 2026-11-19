"use strict";

const express = require("express");
const router = express.Router();
const controller = require("../../controllers/event/speakerController");
const { authenticateToken, checkPermission } = require("../../middlewares/authMiddleware");

router.use(authenticateToken);

router.get("/", checkPermission("speakers", "view"), controller.getSpeakers);
router.post("/", checkPermission("speakers", "create"), controller.createSpeaker);
router.get("/:id", checkPermission("speakers", "view"), controller.getSpeakerById);
router.put("/:id", checkPermission("speakers", "update"), controller.updateSpeaker);
router.delete("/:id", checkPermission("speakers", "delete"), controller.deleteSpeaker);

module.exports = router;

