const express = require("express");
const router = express.Router();
const sessionController = require("../../controllers/mobile/sessionController");
const attendanceController = require("../../controllers/mobile/attendanceController");
const sessionImageController = require("../../controllers/mobile/sessionImageController");
const sessionClosureController = require("../../controllers/mobile/sessionClosureController");
const participantController = require("../../controllers/mobile/participantController");
const upload = require("../../middlewares/uploadMiddleware");
const { authenticateMobile } = require("../../middlewares/mobileAuthMiddleware");
const { requireMobilePermission } = require("../../middlewares/mobilePermissionMiddleware");

router.use(...authenticateMobile);

router.get("/", sessionController.listSessions);
router.get("/:sessionId/closure", sessionClosureController.getSessionClosure);
router.patch(
  "/:sessionId/my-invitation",
  participantController.updateMyInvitationStatus
);
router.patch(
  "/:sessionId/participants/:participantId/invitation",
  requireMobilePermission("event_participants", "update_invitation"),
  participantController.updateInvitationStatus
);
router.get(
  "/:sessionId/branches/:branchId/images",
  sessionImageController.listForBranchSession
);
router.post(
  "/:sessionId/branches/:branchId/images",
  requireMobilePermission("session_closure", "upload_photos"),
  upload.single("file"),
  sessionImageController.uploadForBranchSession
);
router.get("/:sessionId/branches/:branchId/attendance", attendanceController.listAttendanceForBranchSession);
router.get("/:id/attendance", attendanceController.getSessionAttendance);
router.get("/:id", sessionController.getSession);

module.exports = router;
