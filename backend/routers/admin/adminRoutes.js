const express = require("express");
const router = express.Router();
const {
  authenticateToken,
  checkPermission,
} = require("../../middlewares/authMiddleware");
const { testSms } = require("../../controllers/admin/adminTestSmsController");

router.post(
  "/test-sms",
  authenticateToken,
  checkPermission("notification_settings", "update"),
  testSms
);

module.exports = router;
