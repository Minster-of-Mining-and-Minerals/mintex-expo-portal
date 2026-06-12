const express = require("express");
const router = express.Router();
const branchController = require("../../controllers/mobile/branchController");
const attendanceController = require("../../controllers/mobile/attendanceController");
const participantController = require("../../controllers/mobile/participantController");
const checkInController = require("../../controllers/mobile/checkInController");
const {
  validateCreateBranch,
  validateUpdateBranch,
} = require("../../validators/mobile/branchValidator");
const { authenticateMobile } = require("../../middlewares/mobileAuthMiddleware");
const { requireApkRoles } = require("../../utils/mobile/mobileRoles");
const { requireMobilePermission } = require("../../middlewares/mobilePermissionMiddleware");

router.use(...authenticateMobile);

router.get("/", branchController.listBranches);
router.get("/:branchId/check-in-staff", checkInController.listBranchCheckInStaffHandler);
router.get(
  "/:branchId/check-in-logs",
  requireMobilePermission("check_in", "read_logs"),
  checkInController.listBranchCheckInLogsHandler
);
router.get("/:branchId/participants", participantController.listForBranch);
router.get("/:branchId/attendees", participantController.listForBranch);
router.get("/:branchId/attendance", attendanceController.listBranchSessionAttendance);
router.get("/:id", branchController.getBranch);
router.post(
  "/",
  requireApkRoles("admin"),
  validateCreateBranch,
  branchController.createBranch
);
router.patch(
  "/:id",
  requireApkRoles("admin"),
  validateUpdateBranch,
  branchController.updateBranch
);
router.delete("/:id", requireApkRoles("admin"), branchController.deleteBranch);

module.exports = router;
