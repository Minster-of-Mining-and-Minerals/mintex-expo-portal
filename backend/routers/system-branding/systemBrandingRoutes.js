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
const {
  getPublicHeroSlides,
  listHeroSlides,
  createHeroSlide,
  updateHeroSlide,
  deleteHeroSlide,
  reorderHeroSlides,
  updateHeroSettings,
} = require("../../controllers/system-branding/homeHeroSlideController");

router.get("/public", getPublicBranding);

router.put(
  "/",
  authenticateToken,
  checkPermission("system_branding", "update"),
  updateBranding
);

// ── Home page hero slides ──────────────────────────────────────────────────
// Public: active slides for the home page.
router.get("/hero-slides", getPublicHeroSlides);

// Admin (fixed paths before "/:id").
const canReadBranding = [authenticateToken, checkPermission("system_branding", "read")];
const canUpdateBranding = [authenticateToken, checkPermission("system_branding", "update")];

router.get("/hero-slides/admin", ...canReadBranding, listHeroSlides);
router.put("/hero-slides/order", ...canUpdateBranding, reorderHeroSlides);
router.put("/hero-slides/settings", ...canUpdateBranding, updateHeroSettings);
router.post("/hero-slides", ...canUpdateBranding, createHeroSlide);
router.put("/hero-slides/:id", ...canUpdateBranding, updateHeroSlide);
router.delete("/hero-slides/:id", ...canUpdateBranding, deleteHeroSlide);

module.exports = router;
