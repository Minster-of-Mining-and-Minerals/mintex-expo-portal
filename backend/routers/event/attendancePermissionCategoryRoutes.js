const express = require("express");
const router = express.Router();
const attendancePermissionCategoryController = require("../../controllers/event/attendancePermissionCategoryController");
const {
  authenticateToken,
  checkPermission,
} = require("../../middlewares/authMiddleware");

router.use(authenticateToken);

router.get(
  "/",
  checkPermission("attendance_permission_category", "read"),
  attendancePermissionCategoryController.listCategories
);

router.post(
  "/",
  checkPermission("attendance_permission_category", "create"),
  attendancePermissionCategoryController.createCategory
);

router.put(
  "/:id",
  checkPermission("attendance_permission_category", "update"),
  attendancePermissionCategoryController.updateCategory
);

router.delete(
  "/:id",
  checkPermission("attendance_permission_category", "delete"),
  attendancePermissionCategoryController.deleteCategory
);

module.exports = router;
