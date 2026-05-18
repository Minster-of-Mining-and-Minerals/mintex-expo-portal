const express = require("express");
const router = express.Router();
const eventParticipantController = require("../../controllers/event/eventParticipantController");
const absencePermissionController = require("../../controllers/event/absencePermissionController");
const { validateRegisterParticipants, validateUpdateInvitationStatus } = require("../../validators/event/eventParticipantValidator");
const { authenticateToken } = require("../../middlewares/authMiddleware");

// Public routes
router.get("/token/:token", eventParticipantController.getParticipantByToken);

// All other participant routes are protected
router.use(authenticateToken);

router.post("/register", validateRegisterParticipants, eventParticipantController.registerParticipants);
router.get("/me/list", eventParticipantController.getMyParticipations);
router.get(
    "/absence-permission-categories",
    absencePermissionController.listAbsencePermissionCategories
);
router.get("/schedule/:schedule_id", eventParticipantController.getScheduleParticipants);
router.put(
    "/:participantId/absence-permission",
    absencePermissionController.grantParticipantAbsencePermission
);
router.get("/:id", eventParticipantController.getParticipantById);
router.patch("/:id/invitation-status", validateUpdateInvitationStatus, eventParticipantController.updateInvitationStatus);
router.post("/:id/broadcast-invitation", eventParticipantController.broadcastInvitation);
router.get("/:id/qr-code", eventParticipantController.getParticipantQRCode);
router.delete("/:id", eventParticipantController.removeParticipant);

module.exports = router;
