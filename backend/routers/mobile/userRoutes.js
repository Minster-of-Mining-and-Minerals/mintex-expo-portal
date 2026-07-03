const express = require("express");
const router = express.Router();
const userController = require("../../controllers/mobile/userController");
const {
  validateCreateUser,
  validateUpdateUser,
  validateListCandidatesQuery,
  validateAssignUser,
} = require("../../validators/mobile/userValidator");
const { authenticateMobile } = require("../../middlewares/mobileAuthMiddleware");
const { requireApkRoles } = require("../../utils/mobile/mobileRoles");

router.use(...authenticateMobile);

router.get(
  "/candidates",
  requireApkRoles("admin", "event_manager"),
  validateListCandidatesQuery,
  userController.listCandidates
);
router.get(
  "/",
  requireApkRoles("admin", "event_manager"),
  userController.listUsers
);
router.post(
  "/assign",
  requireApkRoles("admin", "event_manager"),
  validateAssignUser,
  userController.assignExistingUser
);
router.get("/:id", userController.getUser);
router.post(
  "/",
  requireApkRoles("admin", "event_manager"),
  validateCreateUser,
  userController.createUser
);
router.patch("/:id", validateUpdateUser, userController.updateUser);
router.delete(
  "/:id",
  requireApkRoles("admin", "event_manager"),
  userController.deleteUser
);

module.exports = router;
