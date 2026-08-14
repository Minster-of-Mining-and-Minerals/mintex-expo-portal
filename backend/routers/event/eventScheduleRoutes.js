const express = require("express");
const router = express.Router();
const eventScheduleController = require("../../controllers/event/eventScheduleController");
const sessionClosureRoutes = require("./sessionClosureRoutes");
const { validateCreateSchedule, validateUpdateSchedule } = require("../../validators/event/eventScheduleValidator");
const { authenticateToken, checkPermission } = require("../../middlewares/authMiddleware");

// All schedule routes are protected
router.use(authenticateToken);

router.post("/", validateCreateSchedule, eventScheduleController.createSchedule);
router.get("/", eventScheduleController.getSchedules);
router.use("/:scheduleId/closure", sessionClosureRoutes);
router.get("/:id", eventScheduleController.getScheduleById);
router.put("/:id", validateUpdateSchedule, eventScheduleController.updateSchedule);
router.delete("/:id", eventScheduleController.deleteSchedule);
router.patch("/:id/status", eventScheduleController.updateScheduleStatus);
router.patch(
  "/:id/publication",
  checkPermission("portal_settings", "update"),
  eventScheduleController.updateSchedulePublication
);
router.get(
  "/:id/failed-sms-count",
  checkPermission("event_participants", "update_invitation"),
  eventScheduleController.getFailedSmsCount
);
router.post(
  "/:id/resend-failed-sms",
  checkPermission("event_participants", "update_invitation"),
  eventScheduleController.resendFailedSms
);

module.exports = router;
