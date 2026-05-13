const express = require("express");
const router = express.Router();
const eventController = require("../../controllers/event/eventController");
const { validateCreateEvent, validateUpdateEvent } = require("../../validators/event/eventValidator");
const { authenticateToken } = require("../../middlewares/authMiddleware");

// All event routes are protected
router.use(authenticateToken);

router.post("/", validateCreateEvent, eventController.createEvent);
router.get("/", eventController.getEvents);
router.get("/:id", eventController.getEventById);
router.put("/:id", validateUpdateEvent, eventController.updateEvent);
router.delete("/:id", eventController.deleteEvent);
router.patch("/:id/toggle-status", eventController.toggleEventStatus);

module.exports = router;
