const express = require("express");
const router = express.Router();
const branchController = require("../../controllers/mobile/branchController");
const {
  validateCreateBranch,
  validateUpdateBranch,
} = require("../../validators/mobile/branchValidator");
const { authenticateMobile } = require("../../middlewares/mobileAuthMiddleware");
const { requireApkRoles } = require("../../utils/mobile/mobileRoles");

router.use(...authenticateMobile);

router.get("/", branchController.listBranches);
router.get("/:id", branchController.getBranch);
router.post(
  "/",
  requireApkRoles("admin"),
  validateCreateBranch,
  branchController.createBranch
);
router.patch(
  "/:id",
  requireApkRoles("admin"),
  validateUpdateBranch,
  branchController.updateBranch
);
router.delete("/:id", requireApkRoles("admin"), branchController.deleteBranch);

module.exports = router;
