"use strict";

const express = require("express");
const router = express.Router();
const controller = require("../../controllers/event/sponsorFulfillmentController");
const authMiddleware = require("../../middlewares/authMiddleware");
const checkPermission = require("../../middlewares/checkPermission");

router.use(authMiddleware);

router.get("/", checkPermission("SPONSORSHIP:VIEW"), controller.listFulfillments);
router.get("/stats", checkPermission("SPONSORSHIP:VIEW"), controller.getFulfillmentStats);
router.post("/", checkPermission("SPONSORSHIP:EDIT"), controller.createFulfillment);
router.patch("/:id", checkPermission("SPONSORSHIP:EDIT"), controller.updateFulfillmentStatus);

module.exports = router;

