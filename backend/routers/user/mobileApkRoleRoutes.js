"use strict";

const express = require("express");
const router = express.Router();

const {
  authenticateToken,
  checkPermission,
} = require("../../middlewares/authMiddleware");

const {
  validateRoleCodeParam,
  validateAssignApkRole,
  validateUpdatePermissions,
  validateAddUsers,
  validateListUsersQuery,
} = require("../../validators/user/mobileApkRoleValidator");

const {
  listRoles,
  getRoleByCode,
  updateRolePermissions,
  listUsers,
  addUsersToRole,
  removeUserFromRole,
  assignApkRole,
  clearApkRole,
} = require("../../controllers/user/mobileApkRoleController");

router.use(authenticateToken);

router.get("/", checkPermission("mobile_apk_roles", "read"), listRoles);

router.get(
  "/users",
  checkPermission("mobile_apk_roles", "read"),
  validateListUsersQuery,
  listUsers
);

router.put(
  "/users/:userId/apk-role",
  checkPermission("mobile_apk_roles", "assign"),
  validateAssignApkRole,
  assignApkRole
);

router.delete(
  "/users/:userId/apk-role",
  checkPermission("mobile_apk_roles", "assign"),
  clearApkRole
);

router.get(
  "/:code",
  checkPermission("mobile_apk_roles", "read"),
  validateRoleCodeParam,
  getRoleByCode
);

router.put(
  "/:code/permissions",
  checkPermission("mobile_apk_roles", "assign"),
  validateRoleCodeParam,
  validateUpdatePermissions,
  updateRolePermissions
);

router.post(
  "/:code/users",
  checkPermission("mobile_apk_roles", "assign"),
  validateRoleCodeParam,
  validateAddUsers,
  addUsersToRole
);

router.delete(
  "/:code/users/:userId",
  checkPermission("mobile_apk_roles", "assign"),
  validateRoleCodeParam,
  removeUserFromRole
);

module.exports = router;
