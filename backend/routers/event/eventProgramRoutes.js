"use strict";

const express = require("express");
const router = express.Router();
const controller = require("../../controllers/event/eventProgramController");
const { authenticateToken, checkPermission } = require("../../middlewares/authMiddleware");

router.use(authenticateToken);

// Conflict checking
router.post("/check-conflicts", checkPermission("event_programs", "view"), controller.checkConflictsEndpoint);

// Categories
router.get("/categories", checkPermission("event_programs", "view"), controller.getCategories);
router.post("/categories", checkPermission("program_categories", "manage"), controller.createCategory);

// Venues
router.get("/venues", checkPermission("event_programs", "view"), controller.getVenues);
router.post("/venues", checkPermission("events", "update"), controller.createVenue);

// Programs CRUD
router.get("/", checkPermission("event_programs", "view"), controller.getPrograms);
router.post("/", checkPermission("event_programs", "create"), controller.createProgram);
router.put("/:id", checkPermission("event_programs", "update"), controller.updateProgram);
router.delete("/:id", checkPermission("event_programs", "delete"), controller.deleteProgram);

module.exports = router;

