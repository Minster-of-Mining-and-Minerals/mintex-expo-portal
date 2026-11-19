"use strict";

const express = require("express");
const router = express.Router();
const controller = require("../../controllers/event/eventEditionController");
const { authenticateToken, checkPermission } = require("../../middlewares/authMiddleware");

router.use(authenticateToken);

// Events CRUD
router.get("/", checkPermission("events", "view"), controller.getEventEditions);
router.post("/", checkPermission("events", "create"), controller.createEventEdition);
router.get("/:id", checkPermission("events", "view"), controller.getEventEditionById);
router.put("/:id", checkPermission("events", "update"), controller.updateEventEdition);
router.patch("/:id/status", checkPermission("events", "publish"), controller.toggleEventStatus);

// Event Day management
router.put("/days/:id", checkPermission("event_days", "manage"), controller.updateEventDay);

module.exports = router;

