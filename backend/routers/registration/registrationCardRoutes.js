"use strict";

const express = require("express");
const router = express.Router();
const controller = require("../../controllers/registration/registrationCardController");
const { authenticateToken, checkPermission } = require("../../middlewares/authMiddleware");

router.use(authenticateToken);

// List cards
router.get("/", checkPermission("registration_cards", "view"), controller.listCards);

// Reorder cards
router.patch("/reorder", checkPermission("registration_cards", "update"), controller.reorderCards);

// Create card
router.post("/", checkPermission("registration_cards", "create"), controller.createCard);

// Get card by ID
router.get("/:id", checkPermission("registration_cards", "view"), controller.getCardById);

// Update card
router.put("/:id", checkPermission("registration_cards", "update"), controller.updateCard);

// Update card status (PUBLISHED, UNPUBLISHED, DRAFT, ARCHIVED)
router.patch("/:id/status", checkPermission("registration_cards", "update"), controller.updateCardStatus);

// Delete / Archive card
router.delete("/:id", checkPermission("registration_cards", "archive"), controller.deleteCard);

module.exports = router;

