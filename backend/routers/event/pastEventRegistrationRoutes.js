const express = require("express");
const router = express.Router();
const pastEventUpload = require("../../middlewares/pastEventUploadMiddleware");
const pastEventRegistrationController = require("../../controllers/event/pastEventRegistrationController");

function handleUpload(req, res, next) {
  pastEventUpload.array("files", 10)(req, res, (err) => {
    if (err) {
      return res.status(400).json({
        success: false,
        message: err.message || "Invalid file upload",
      });
    }
    next();
  });
}

/** Public — no authentication required */
router.get("/config", pastEventRegistrationController.getConfig);
router.get("/events", pastEventRegistrationController.listEvents);
router.post(
  "/",
  handleUpload,
  pastEventRegistrationController.submitRegistration
);

module.exports = router;
