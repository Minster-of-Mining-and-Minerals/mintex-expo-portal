const express = require("express");
const router = express.Router();
const checkInLogController = require("../../controllers/event/checkInLogController");
const { validateCheckInByQR, validateCheckInByCode } = require("../../validators/event/checkInValidator");
const { authenticateToken, checkPermission } = require("../../middlewares/authMiddleware");

router.post(
  "/qr",
  authenticateToken,
  checkPermission("check_in", "qr"),
  validateCheckInByQR,
  checkInLogController.checkInByQR
);

router.post(
  "/code",
  authenticateToken,
  checkPermission("check_in", "manual"),
  validateCheckInByCode,
  checkInLogController.checkInByCode
);

router.use(authenticateToken);

router.get(
  "/schedule/:schedule_id/logs",
  checkPermission("check_in", "read_logs"),
  checkInLogController.getScheduleCheckInLogs
);

router.get(
  "/status/user/:user_id/schedule/:schedule_id",
  checkPermission("check_in", "read_status"),
  checkInLogController.getParticipantCheckInStatus
);

router.get(
  "/schedule/:schedule_id/stats",
  checkPermission("check_in", "read_stats"),
  checkInLogController.getCheckInStatistics
);

module.exports = router;
