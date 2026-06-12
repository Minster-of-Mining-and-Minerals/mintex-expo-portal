"use strict";

const { formatMobileUser } = require("./formatMobileUser");
const {
  collectPermissionKeysFromUser,
  getUserPermissionKeys,
  userHasPermission,
} = require("../userPermissions");

function permissionKeysFromUser(user) {
  return Array.from(collectPermissionKeysFromUser(user)).sort();
}

function buildMobileUserWithPermissions(user) {
  const mobileUser = formatMobileUser(user);
  if (!mobileUser) return null;
  return {
    ...mobileUser,
    permissions: permissionKeysFromUser(user),
  };
}

function buildMobileCapabilities(permissions) {
  const set = new Set(
    (permissions || []).map((key) => String(key).toLowerCase())
  );

  return {
    canCheckInQr: set.has("check_in:qr"),
    canCheckInManual: set.has("check_in:manual"),
    canViewCheckInLogs: set.has("check_in:read_logs"),
    canViewCheckInStatus: set.has("check_in:read_status"),
    canViewCheckInStats: set.has("check_in:read_stats"),
    canUploadSessionPhotos: set.has("session_closure:upload_photos"),
    canViewSessionPhotos: set.has("session_closure:view_submissions"),
    canViewSessionClosure:
      set.has("session_closure:access") ||
      set.has("session_closure:view_submissions") ||
      set.has("session_closure:upload_photos"),
    canUpdateInvitation: set.has("event_participants:update_invitation"),
    canReceiveSessionLink: set.has("event_schedules:receive_session_link"),
  };
}

function userHasPermissionKey(permissions, resource, action) {
  const key = `${resource}:${action}`.toLowerCase();
  return (permissions || []).some((p) => String(p).toLowerCase() === key);
}

module.exports = {
  permissionKeysFromUser,
  buildMobileUserWithPermissions,
  buildMobileCapabilities,
  userHasPermissionKey,
  getUserPermissionKeys,
  userHasPermission,
};
