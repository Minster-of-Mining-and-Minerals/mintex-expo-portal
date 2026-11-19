"use strict";

const express = require("express");
const router = express.Router();
const notificationController = require("../../controllers/event/eventNotificationController");
const authMiddleware = require("../../middlewares/authMiddleware");

// Allow public unread count check with email parameter or authenticated
router.get("/unread-count", notificationController.getUnreadCount);
router.get("/", notificationController.listNotifications);
router.patch("/:id/read", notificationController.markAsRead);

// Protected announcement creation
router.post("/announcement", authMiddleware, notificationController.createAnnouncement);

module.exports = router;

