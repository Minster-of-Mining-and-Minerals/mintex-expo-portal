"use strict";

const { sendMobileError } = require("../utils/mobile/mobileErrors");
const {
  getUserPermissionKeys,
  userHasPermission,
} = require("../utils/userPermissions");
const { userHasPermissionKey } = require("../utils/mobile/mobilePermissions");

async function attachMobilePermissions(req, res, next) {
  try {
    if (!req.user?.user_id) {
      return sendMobileError(res, 401, "unauthorized", "Authentication required.");
    }
    const keys = await getUserPermissionKeys(req.user.user_id);
    req.user.permissions = Array.from(keys);
    next();
  } catch (error) {
    console.error("attachMobilePermissions error:", error);
    return sendMobileError(
      res,
      500,
      "internal_error",
      "Internal server error."
    );
  }
}

function requireMobilePermission(resource, action) {
  return async (req, res, next) => {
    try {
      if (
        req.user?.permissions &&
        userHasPermissionKey(req.user.permissions, resource, action)
      ) {
        return next();
      }

      const allowed = await userHasPermission(
        req.user.user_id,
        resource,
        action
      );
      if (!allowed) {
        return sendMobileError(
          res,
          403,
          "forbidden",
          "You do not have permission for this action."
        );
      }

      if (!req.user.permissions) {
        req.user.permissions = Array.from(
          await getUserPermissionKeys(req.user.user_id)
        );
      }

      next();
    } catch (error) {
      console.error("requireMobilePermission error:", error);
      return sendMobileError(
        res,
        500,
        "internal_error",
        "Internal server error."
      );
    }
  };
}

module.exports = {
  attachMobilePermissions,
  requireMobilePermission,
};
