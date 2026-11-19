"use strict";

const express = require("express");
const router = express.Router();
const controller = require("../../controllers/sponsorship/sponsorshipApplicationController");
const { authenticateToken, checkPermission } = require("../../middlewares/authMiddleware");

// All admin routes require authentication
router.use(authenticateToken);

// Export applications as CSV
router.get("/export", checkPermission("sponsorship_applications", "export"), controller.exportApplications);

// List sponsorship applications
router.get("/", checkPermission("sponsorship_applications", "view"), controller.listApplications);

// Get single application with responses and payment history
router.get("/:id", checkPermission("sponsorship_applications", "view"), controller.getApplicationById);

// Update application payment status
router.patch("/:id/payment-status", checkPermission("sponsorship_applications", "update"), controller.updatePaymentStatus);

// Record payment transaction
router.post("/:id/payments", checkPermission("sponsorship_payments", "verify"), controller.recordPayment);

module.exports = router;

