const express = require("express");
const router = express.Router();
const {
  authenticateToken,
  checkPermission,
} = require("../../middlewares/authMiddleware");
const {
  getSettings,
  updateSettings,
  sendTestNotification,
  listLogs,
} = require("../../controllers/notification-settings/notificationSettingsController");

router.get(
  "/",
  authenticateToken,
  checkPermission("notification_settings", "read"),
  getSettings
);

router.put(
  "/",
  authenticateToken,
  checkPermission("notification_settings", "update"),
  updateSettings
);

router.post(
  "/test",
  authenticateToken,
  checkPermission("notification_settings", "update"),
  sendTestNotification
);

router.get(
  "/logs",
  authenticateToken,
  checkPermission("notification_logs", "read"),
  listLogs
);

module.exports = router;
