"use strict";

const express = require("express");
const router = express.Router();
const controller = require("../../controllers/event/sponsorFulfillmentController");
const { authenticateToken, checkPermission } = require("../../middlewares/authMiddleware");

router.use(authenticateToken);

router.get("/", checkPermission("SPONSORSHIP", "VIEW"), controller.listFulfillments);
router.get("/stats", checkPermission("SPONSORSHIP", "VIEW"), controller.getFulfillmentStats);
router.post("/", checkPermission("SPONSORSHIP", "EDIT"), controller.createFulfillment);
router.patch("/:id", checkPermission("SPONSORSHIP", "EDIT"), controller.updateFulfillmentStatus);

module.exports = router;
