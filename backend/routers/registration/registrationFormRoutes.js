"use strict";

const express = require("express");
const router = express.Router();
const controller = require("../../controllers/registration/registrationFormController");
const { authenticateToken, checkPermission } = require("../../middlewares/authMiddleware");

// All admin form routes require authentication
router.use(authenticateToken);

// List forms
router.get("/", checkPermission("registration_forms", "view"), controller.listForms);

// Create form
router.post("/", checkPermission("registration_forms", "create"), controller.createForm);

// Get single form by ID
router.get("/:id", checkPermission("registration_forms", "view"), controller.getFormById);

// Update form metadata
router.put("/:id", checkPermission("registration_forms", "update"), controller.updateForm);

// Update form schema
router.put("/:id/schema", checkPermission("registration_forms", "update"), controller.updateFormSchema);

// Duplicate form
router.post("/:id/duplicate", checkPermission("registration_forms", "create"), controller.duplicateForm);

// Update status (DRAFT, ACTIVE, ARCHIVED)
router.patch("/:id/status", checkPermission("registration_forms", "update"), controller.updateFormStatus);

// Archive form
router.delete("/:id", checkPermission("registration_forms", "archive"), controller.archiveForm);

module.exports = router;

