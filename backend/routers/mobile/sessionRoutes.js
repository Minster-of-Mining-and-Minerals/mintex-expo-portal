const express = require("express");
const router = express.Router();
const sessionController = require("../../controllers/mobile/sessionController");
const attendanceController = require("../../controllers/mobile/attendanceController");
const { authenticateMobile } = require("../../middlewares/mobileAuthMiddleware");

router.use(...authenticateMobile);

router.get("/", sessionController.listSessions);
router.get("/:sessionId/branches/:branchId/attendance", attendanceController.listAttendanceForBranchSession);
router.get("/:id/attendance", attendanceController.getSessionAttendance);
router.get("/:id", sessionController.getSession);

module.exports = router;
