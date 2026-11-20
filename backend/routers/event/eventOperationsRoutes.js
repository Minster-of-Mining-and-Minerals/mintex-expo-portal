"use strict";

const express = require("express");
const router = express.Router();
const controller = require("../../controllers/event/eventOperationsController");
const { authenticateToken, checkPermission } = require("../../middlewares/authMiddleware");

router.use(authenticateToken);

router.get("/overview", checkPermission("ATTENDANCE", "ANALYTICS"), controller.getOperationsOverview);

module.exports = router;
