"use strict";

const express = require("express");
const router = express.Router();
const controller = require("../../controllers/event/eventOperationsController");
const authMiddleware = require("../../middlewares/authMiddleware");
const checkPermission = require("../../middlewares/checkPermission");

router.use(authMiddleware);

router.get("/overview", checkPermission("ATTENDANCE:ANALYTICS"), controller.getOperationsOverview);

module.exports = router;

