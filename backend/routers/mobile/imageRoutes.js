const express = require("express");
const router = express.Router();
const sessionImageController = require("../../controllers/mobile/sessionImageController");
const { authenticateMobile } = require("../../middlewares/mobileAuthMiddleware");

router.use(...authenticateMobile);

router.delete("/:imageId", sessionImageController.deleteImage);

module.exports = router;
