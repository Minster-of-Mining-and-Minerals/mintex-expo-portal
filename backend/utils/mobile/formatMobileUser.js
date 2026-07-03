"use strict";

const APK_TO_MOBILE_ROLE = {
  admin: "system_admin",
  event_manager: "event_manager",
  agent: "agent",
};

function mapApkRoleToMobileRole(apkRole) {
  return APK_TO_MOBILE_ROLE[apkRole] ?? null;
}

function formatMobileUser(user) {
  const role = mapApkRoleToMobileRole(user.apk_role);
  if (!role) {
    return null;
  }

  const createdAt = user.created_at
    ? new Date(user.created_at).toISOString()
    : new Date().toISOString();

  const formatted = {
    id: user.user_id,
    name: user.full_name,
    email: user.email,
    gender: user.gender === "FEMALE" ? "FEMALE" : "MALE",
    role,
    enabled: Boolean(user.is_active),
    createdAt,
  };

  if (user.phone_number) {
    formatted.phone = user.phone_number;
  }

  if (user.structure_id) {
    formatted.assignedBranchId = user.structure_id;
  }

  return formatted;
}

const MOBILE_TO_APK_ROLE = {
  system_admin: "admin",
  event_manager: "event_manager",
  agent: "agent",
};

function mapMobileRoleToApkRole(mobileRole) {
  return MOBILE_TO_APK_ROLE[mobileRole] ?? null;
}

function formatMobileUserCandidate(user) {
  const formatted = {
    id: user.user_id,
    name: user.full_name,
    email: user.email,
    gender: user.gender === "FEMALE" ? "FEMALE" : "MALE",
    assignedBranchId: user.structure_id,
  };

  if (user.phone_number) {
    formatted.phone = user.phone_number;
  }

  return formatted;
}

module.exports = {
  formatMobileUser,
  formatMobileUserCandidate,
  mapApkRoleToMobileRole,
  mapMobileRoleToApkRole,
};
