"use strict";

/** Seeded / business rules for role visibility and structure binding */
const ROLE_ACCESS_SCOPE = {
  PRIVATE: "private",
  PUBLIC: "public",
  STRUCTURE: "structure",
};

const SUPER_ADMIN_ROLE_ID = "00000000-0000-4000-8000-000000000002";
const USER_ROLE_ID = "00000000-0000-4000-8000-000000000003";

function isGlobalAdminUser(user) {
  if (!user) return false;
  return user.structure_id == null;
}

/**
 * Whether the acting user may see this role in listings / GET by id.
 */
function canActingUserSeeRole(actingUser, roleJson) {
  if (!roleJson) return false;
  const scope = roleJson.access_scope || ROLE_ACCESS_SCOPE.STRUCTURE;
  if (isGlobalAdminUser(actingUser)) return true;
  if (scope === ROLE_ACCESS_SCOPE.PRIVATE) return false;
  if (scope === ROLE_ACCESS_SCOPE.PUBLIC) return true;
  if (scope === ROLE_ACCESS_SCOPE.STRUCTURE) {
    const sid = actingUser?.structure_id;
    return sid != null && roleJson.structure_id != null && String(roleJson.structure_id) === String(sid);
  }
  return false;
}

/**
 * Whether actingUser may assign `role` to `targetUser`.
 */
function canAssignRoleToUser(actingUser, targetUser, roleJson) {
  if (!roleJson) return false;
  const scope = roleJson.access_scope || ROLE_ACCESS_SCOPE.STRUCTURE;

  if (scope === ROLE_ACCESS_SCOPE.PRIVATE) {
    return (
      isGlobalAdminUser(actingUser) &&
      isGlobalAdminUser(targetUser)
    );
  }

  if (scope === ROLE_ACCESS_SCOPE.PUBLIC) {
    if (isGlobalAdminUser(actingUser)) return true;
    if (!actingUser?.structure_id) return false;
    if (!targetUser?.structure_id) return false;
    return String(actingUser.structure_id) === String(targetUser.structure_id);
  }

  if (scope === ROLE_ACCESS_SCOPE.STRUCTURE) {
    if (!roleJson.structure_id) return false;
    if (isGlobalAdminUser(actingUser)) return true;
    if (!actingUser?.structure_id || !targetUser?.structure_id) return false;
    const sameStructure =
      String(actingUser.structure_id) === String(targetUser.structure_id);
    const roleInStructure =
      String(roleJson.structure_id) === String(actingUser.structure_id);
    return sameStructure && roleInStructure;
  }

  return false;
}

function canActingUserMutateRole(actingUser, roleJson) {
  if (!roleJson) return false;
  const scope = roleJson.access_scope || ROLE_ACCESS_SCOPE.STRUCTURE;
  if (isGlobalAdminUser(actingUser)) return true;
  if (scope === ROLE_ACCESS_SCOPE.PRIVATE || scope === ROLE_ACCESS_SCOPE.PUBLIC) {
    return false;
  }
  if (scope === ROLE_ACCESS_SCOPE.STRUCTURE) {
    const sid = actingUser?.structure_id;
    return (
      sid != null &&
      roleJson.structure_id != null &&
      String(roleJson.structure_id) === String(sid)
    );
  }
  return false;
}

module.exports = {
  ROLE_ACCESS_SCOPE,
  SUPER_ADMIN_ROLE_ID,
  USER_ROLE_ID,
  isGlobalAdminUser,
  canActingUserSeeRole,
  canAssignRoleToUser,
  canActingUserMutateRole,
};
