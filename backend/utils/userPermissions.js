const {
    User,
    Role,
    RolePermission,
    Permission,
    PermissionGroup,
} = require("../models");

const RECEIVE_SESSION_LINK_PERMISSION = "event_schedules:receive_session_link";

/**
 * Loads a user with roles (and role permissions) and permission groups (and group permissions).
 */
async function getUserWithPermissionSources(userId) {
    return User.findByPk(userId, {
        include: [
            {
                model: Role,
                as: "roles",
                through: { attributes: [] },
                include: [
                    {
                        model: RolePermission,
                        as: "rolePermissions",
                        include: [
                            {
                                model: Permission,
                                as: "permission",
                                attributes: ["resource", "action", "is_active"],
                            },
                        ],
                    },
                ],
            },
            {
                model: PermissionGroup,
                as: "permissionGroups",
                through: { attributes: [] },
                where: { is_active: true },
                required: false,
                include: [
                    {
                        model: Permission,
                        as: "permissions",
                        attributes: ["resource", "action", "is_active"],
                        through: { attributes: [] },
                    },
                ],
            },
        ],
    });
}

/**
 * Aggregates permission keys from roles and permission groups (lowercase resource:action).
 */
function collectPermissionKeysFromUser(user) {
    const permissionsSet = new Set();

    user?.roles?.forEach((role) => {
        role.rolePermissions?.forEach((rp) => {
            const perm = rp.permission;
            if (perm && perm.is_active !== false) {
                permissionsSet.add(
                    `${perm.resource}:${perm.action}`.toLowerCase()
                );
            }
        });
    });

    user?.permissionGroups?.forEach((group) => {
        group.permissions?.forEach((perm) => {
            if (perm && perm.is_active !== false) {
                permissionsSet.add(
                    `${perm.resource}:${perm.action}`.toLowerCase()
                );
            }
        });
    });

    return permissionsSet;
}

async function getUserPermissionKeys(userId) {
    const user = await getUserWithPermissionSources(userId);
    if (!user) return new Set();
    return collectPermissionKeysFromUser(user);
}

async function userHasPermission(userId, resource, action) {
    const keys = await getUserPermissionKeys(userId);
    return keys.has(`${resource}:${action}`.toLowerCase());
}

async function userCanReceiveSessionLink(userId) {
    return userHasPermission(userId, "event_schedules", "receive_session_link");
}

module.exports = {
    RECEIVE_SESSION_LINK_PERMISSION,
    getUserWithPermissionSources,
    collectPermissionKeysFromUser,
    getUserPermissionKeys,
    userHasPermission,
    userCanReceiveSessionLink,
};
