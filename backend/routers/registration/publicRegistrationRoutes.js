"use strict";

const express = require("express");
const router = express.Router();
const controller = require("../../controllers/registration/publicRegistrationController");
const { registrationUpload } = require("../../middlewares/registrationUploadMiddleware");

// Public list of published cards
router.get("/cards", controller.getPublicCards);

// Public card and assigned active form definition by slug or ID
router.get("/cards/:slug", controller.getPublicCardBySlug);

// Public file upload for registration form
router.post(
  "/upload",
  registrationUpload.single("file"),
  controller.uploadRegistrationFile
);

// Public registration submission (supports JSON and multipart upload)
router.post(
  "/submit",
  registrationUpload.any(),
  controller.submitRegistration
);

module.exports = router;

