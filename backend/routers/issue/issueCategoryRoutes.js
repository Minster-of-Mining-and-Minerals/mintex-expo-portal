const express = require("express");
const router = express.Router();

const {
  authenticateToken,
  checkPermission,
} = require("../../middlewares/authMiddleware");

const {
  validateCreateCategory,
  validateUpdateCategory,
  validateReorderCategories,
} = require("../../validators/issue/issueCategoryValidator");

const {
  listCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,
  reorderCategories,
} = require("../../controllers/issue/issueCategoryController");

router.use(authenticateToken);

router.get("/", listCategories);
router.post(
  "/",
  checkPermission("issue_categories", "create"),
  validateCreateCategory,
  createCategory
);
router.post(
  "/reorder",
  checkPermission("issue_categories", "update"),
  validateReorderCategories,
  reorderCategories
);
router.get("/:id", checkPermission("issue_categories", "read"), getCategoryById);
router.put(
  "/:id",
  checkPermission("issue_categories", "update"),
  validateUpdateCategory,
  updateCategory
);
router.delete(
  "/:id",
  checkPermission("issue_categories", "delete"),
  deleteCategory
);

module.exports = router;
