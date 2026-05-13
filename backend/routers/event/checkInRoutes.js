const express = require("express");
const router = express.Router();
const checkInLogController = require("../../controllers/event/checkInLogController");
const { validateCheckInByQR, validateCheckInByCode } = require("../../validators/event/checkInValidator");
const { authenticateToken } = require("../../middlewares/authMiddleware");

// Public check-in routes (temporary for testing)
router.post("/qr", validateCheckInByQR, checkInLogController.checkInByQR);
router.post("/code", validateCheckInByCode, checkInLogController.checkInByCode);

// All other check-in routes are protected
router.use(authenticateToken);
router.get("/schedule/:schedule_id/logs", checkInLogController.getScheduleCheckInLogs);
router.get("/status/user/:user_id/schedule/:schedule_id", checkInLogController.getParticipantCheckInStatus);
router.get("/schedule/:schedule_id/stats", checkInLogController.getCheckInStatistics);

module.exports = router;
