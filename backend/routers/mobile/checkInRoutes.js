const express = require("express");
const router = express.Router();
const checkInController = require("../../controllers/mobile/checkInController");
const {
  validateMobileCheckInByCode,
  validateMobileCheckInByQr,
} = require("../../validators/mobile/checkInValidator");
const { authenticateMobile } = require("../../middlewares/mobileAuthMiddleware");
const { requireMobilePermission } = require("../../middlewares/mobilePermissionMiddleware");

router.use(...authenticateMobile);

router.post(
  "/code",
  requireMobilePermission("check_in", "manual"),
  validateMobileCheckInByCode,
  checkInController.checkInByCodeHandler
);

router.post(
  "/qr",
  requireMobilePermission("check_in", "qr"),
  validateMobileCheckInByQr,
  checkInController.checkInByQrHandler
);

router.get("/my-logs", checkInController.listMyLogs);

module.exports = router;
