"use strict";

const express = require("express");
const router = express.Router();

const {
  authenticateToken,
  checkPermission,
} = require("../../middlewares/authMiddleware");

const {
  validateAssignApkRole,
  validateListUsersQuery,
} = require("../../validators/user/mobileApkRoleValidator");

const {
  listRoles,
  listUsers,
  assignApkRole,
  clearApkRole,
} = require("../../controllers/user/mobileApkRoleController");

router.use(authenticateToken);

router.get(
  "/",
  checkPermission("mobile_apk_roles", "read"),
  listRoles
);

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

module.exports = router;
