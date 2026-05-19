const express = require("express");
const router = express.Router();

const {
  authenticateToken,
  checkPermission,
} = require("../../middlewares/authMiddleware");

const {
  validateCreateDepartment,
  validateUpdateDepartment,
  validateAssignUsers,
  validateRemoveUser,
  validateListQuery,
} = require("../../validators/structure/departmentValidator");

const {
  createDepartment,
  getDepartments,
  getDepartmentById,
  updateDepartment,
  deleteDepartment,
  assignUsersToDepartment,
  removeUserFromDepartment,
} = require("../../controllers/structure/departmentController");

router.use(authenticateToken);

router.get(
  "/",
  checkPermission("departments", "read"),
  validateListQuery,
  getDepartments
);
router.post(
  "/",
  checkPermission("departments", "create"),
  validateCreateDepartment,
  createDepartment
);

router.post(
  "/users/assign",
  checkPermission("departments", "assign_users"),
  validateAssignUsers,
  assignUsersToDepartment
);
router.post(
  "/users/remove",
  checkPermission("departments", "assign_users"),
  validateRemoveUser,
  removeUserFromDepartment
);

router.get(
  "/:id",
  checkPermission("departments", "read"),
  getDepartmentById
);
router.put(
  "/:id",
  checkPermission("departments", "update"),
  validateUpdateDepartment,
  updateDepartment
);
router.delete(
  "/:id",
  checkPermission("departments", "delete"),
  deleteDepartment
);

module.exports = router;
