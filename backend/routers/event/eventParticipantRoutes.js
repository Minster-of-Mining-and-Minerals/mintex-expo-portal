const express = require("express");
const router = express.Router();
const eventParticipantController = require("../../controllers/event/eventParticipantController");
const absencePermissionController = require("../../controllers/event/absencePermissionController");
const { validateRegisterParticipants, validateUpdateInvitationStatus } = require("../../validators/event/eventParticipantValidator");
const { authenticateToken } = require("../../middlewares/authMiddleware");

const multer = require("multer");
const upload = multer({ dest: "uploads/" }); // Configure properly based on existing app storage

// Public routes
router.get("/token/:token", eventParticipantController.getParticipantByToken);
router.post(
    "/schedule/:schedule_id/register",
    upload.single("profile_picture"),
    eventParticipantController.registerPublicParticipant
);

// All other participant routes are protected
router.use(authenticateToken);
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
router.get("/:id/qr-code", eventParticipantController.getParticipantQRCode);
router.delete("/:id", eventParticipantController.removeParticipant);

module.exports = router;
