const express = require("express");
const router = express.Router();
const {
  authenticateToken,
  checkPermission,
} = require("../../middlewares/authMiddleware");
const {
  getSettings,
  getPublicSettings,
  updateSettings,
} = require("../../controllers/portal-settings/portalSettingsController");
const pastEventRegistrationController = require("../../controllers/event/pastEventRegistrationController");
const pastEventUpload = require("../../middlewares/pastEventUploadMiddleware");

function handleUpload(req, res, next) {
  pastEventUpload.fields([
    { name: "files", maxCount: 10 },
    { name: "reference_files", maxCount: 5 },
  ])(req, res, (err) => {
    if (err) {
      return res.status(400).json({
        success: false,
        message: err.message || "Invalid file upload",
      });
    }
    next();
  });
}

router.get("/public", getPublicSettings);

router.get(
  "/events",
  authenticateToken,
  checkPermission("portal_settings", "read"),
  pastEventRegistrationController.listAdminEvents
);

router.get(
  "/past-registrations",
  authenticateToken,
  checkPermission("portal_settings", "read"),
  pastEventRegistrationController.listSubmissions
);

router.put(
  "/past-registrations/:scheduleId",
  authenticateToken,
  checkPermission("portal_settings", "update"),
  handleUpload,
  pastEventRegistrationController.updateSubmission
);

router.delete(
  "/past-registrations/:scheduleId",
  authenticateToken,
  checkPermission("portal_settings", "update"),
  pastEventRegistrationController.deleteSubmission
);

router.patch(
  "/past-registrations/:scheduleId/publish",
  authenticateToken,
  checkPermission("portal_settings", "update"),
  pastEventRegistrationController.publishSubmission
);

router.patch(
  "/past-registrations/:scheduleId/unpublish",
  authenticateToken,
  checkPermission("portal_settings", "update"),
  pastEventRegistrationController.unpublishSubmission
);

router.get(
  "/",
  authenticateToken,
  checkPermission("portal_settings", "read"),
  getSettings
);

router.put(
  "/",
  authenticateToken,
  checkPermission("portal_settings", "update"),
  updateSettings
);

module.exports = router;
