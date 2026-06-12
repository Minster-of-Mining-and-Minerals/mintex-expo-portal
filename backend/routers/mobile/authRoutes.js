const express = require("express");
const router = express.Router();
const authController = require("../../controllers/mobile/authController");
const {
  validateMobileLogin,
  validateMobileForgotPassword,
  validateMobileChangePassword,
} = require("../../validators/mobile/authValidator");
const { authenticateMobile } = require("../../middlewares/mobileAuthMiddleware");

router.post("/login", validateMobileLogin, authController.login);
router.post("/forgot-password", validateMobileForgotPassword, authController.forgotPassword);

router.post("/logout", ...authenticateMobile, authController.logout);
router.get("/me", ...authenticateMobile, authController.getMe);
router.get("/capabilities", ...authenticateMobile, authController.getCapabilities);
router.post("/password", ...authenticateMobile, validateMobileChangePassword, authController.changePassword);

module.exports = router;
