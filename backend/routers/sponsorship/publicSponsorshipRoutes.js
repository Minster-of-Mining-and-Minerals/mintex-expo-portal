"use strict";

const express = require("express");
const router = express.Router();
const controller = require("../../controllers/sponsorship/publicSponsorshipController");

// Public endpoints - No authentication required
router.get("/levels", controller.getPublicLevels);
router.get("/levels/:identifier", controller.getPublicLevelBySlug);
router.get("/sponsors", controller.getPublicSponsors);

module.exports = router;

