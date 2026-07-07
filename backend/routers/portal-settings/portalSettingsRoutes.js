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

router.get("/public", getPublicSettings);

router.get(
  "/past-registrations",
  authenticateToken,
  checkPermission("portal_settings", "read"),
  pastEventRegistrationController.listSubmissions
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
