"use strict";

const express = require("express");
const router = express.Router();
const controller = require("../../controllers/event/exhibitionController");
const { authenticateToken, checkPermission } = require("../../middlewares/authMiddleware");

router.use(authenticateToken);

// Areas
router.get("/areas", checkPermission("exhibition", "view"), controller.getExhibitionAreas);
router.post("/areas", checkPermission("exhibition", "manage"), controller.createExhibitionArea);
router.put("/areas/:id", checkPermission("exhibition", "manage"), controller.updateExhibitionArea);

// Slots
router.get("/slots", checkPermission("exhibition", "view"), controller.getExhibitionSlots);
router.post("/slots", checkPermission("exhibition", "manage"), controller.createExhibitionSlot);

// Allocations
router.get("/eligible-companies", checkPermission("exhibition", "allocate"), controller.getEligibleCompanies);
router.post("/allocate", checkPermission("exhibition", "allocate"), controller.allocateSlot);
router.post("/release", checkPermission("exhibition", "allocate"), controller.releaseSlot);

module.exports = router;

