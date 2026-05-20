const express = require("express");
const router = express.Router();

const {
  authenticateToken,
  checkPermission,
} = require("../../middlewares/authMiddleware");

const {
  validateCreatePriority,
  validateUpdatePriority,
  validateReorder,
  validatePreview,
} = require("../../validators/issue/issuePriorityValidator");

const {
  listPriorities,
  getPriorityById,
  createPriority,
  updatePriority,
  deletePriority,
  reorderPriorities,
  previewEscalationFlow,
} = require("../../controllers/issue/issuePriorityController");

router.use(authenticateToken);

router.get("/", checkPermission("issue_priorities", "read"), listPriorities);
router.post(
  "/",
  checkPermission("issue_priorities", "create"),
  validateCreatePriority,
  createPriority
);
router.post(
  "/reorder",
  checkPermission("issue_priorities", "update"),
  validateReorder,
  reorderPriorities
);
router.post(
  "/preview",
  checkPermission("issue_priorities", "read"),
  validatePreview,
  previewEscalationFlow
);
router.get("/:id", checkPermission("issue_priorities", "read"), getPriorityById);
router.put(
  "/:id",
  checkPermission("issue_priorities", "update"),
  validateUpdatePriority,
  updatePriority
);
router.delete(
  "/:id",
  checkPermission("issue_priorities", "delete"),
  deletePriority
);

module.exports = router;
