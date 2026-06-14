const express = require("express");
const router = express.Router();
const publicEventPortalController = require("../../controllers/event/publicEventPortalController");

/** Public — no authentication required */
router.get("/", publicEventPortalController.getPublicEventsCatalog);

module.exports = router;
