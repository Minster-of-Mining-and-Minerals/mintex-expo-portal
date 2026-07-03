"use strict";

const { sendMobileError } = require("./mobileErrors");

const MOBILE_TO_APK_ROLE = {
  system_admin: "admin",
  event_manager: "event_manager",
  agent: "agent",
};

function mapMobileRoleToApkRole(mobileRole) {
  return MOBILE_TO_APK_ROLE[mobileRole] ?? null;
}

function isApkAdmin(apkRole) {
  return apkRole === "admin";
}

function isApkEventManager(apkRole) {
  return apkRole === "event_manager";
}

function isApkCheckInStaff(apkRole) {
  return apkRole === "event_manager" || apkRole === "agent";
}

function requireApkRoles(...apkRoles) {
  return (req, res, next) => {
    if (!req.user?.apk_role || !apkRoles.includes(req.user.apk_role)) {
      return sendMobileError(res, 403, "forbidden", "You do not have permission for this action.");
    }
    next();
  };
}

module.exports = {
  mapMobileRoleToApkRole,
  isApkAdmin,
  isApkEventManager,
  isApkCheckInStaff,
  requireApkRoles,
};
