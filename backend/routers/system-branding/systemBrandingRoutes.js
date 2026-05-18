const express = require("express");
const router = express.Router();
const {
  authenticateToken,
  checkPermission,
} = require("../../middlewares/authMiddleware");
const {
  getPublicBranding,
  updateBranding,
} = require("../../controllers/system-branding/systemBrandingController");

router.get("/public", getPublicBranding);

router.put(
  "/",
  authenticateToken,
  checkPermission("system_branding", "update"),
  updateBranding
);

module.exports = router;
