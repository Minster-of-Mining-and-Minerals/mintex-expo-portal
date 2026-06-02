const {
    User,
    Role,
    RolePermission,
    Permission,
    PermissionGroup,
    Structure,
    Department,
    MobileApkRole,
} = require("../models");

const RECEIVE_SESSION_LINK_PERMISSION = "event_schedules:receive_session_link";
const AUTO_PRESENT_PERMISSION = "event_schedules:auto_present";

/**
 * Loads a user with roles (and role permissions), permission groups (and group permissions),
 * and mobile APK role permissions when `users.apk_role` is set.
 */
async function getUserWithPermissionSources(userId, options = {}) {
    const { attributes, extraIncludes = [] } = options;

    return User.findByPk(userId, {
        ...(attributes !== undefined ? { attributes } : {}),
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
            {
                model: MobileApkRole,
                as: "mobileApkRole",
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
            ...extraIncludes,
        ],
    });
}

/**
 * Aggregates permission keys from roles, permission groups, and mobile APK role (lowercase resource:action).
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

    user?.mobileApkRole?.permissions?.forEach((perm) => {
        if (perm && perm.is_active !== false) {
            permissionsSet.add(`${perm.resource}:${perm.action}`.toLowerCase());
        }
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

/**
 * Returns user IDs (subset of userIds) that have the given permission via roles or groups.
 */
async function getUserIdsWithPermission(userIds, resource, action) {
    if (!userIds?.length) return new Set();

    const users = await User.findAll({
        where: { user_id: userIds, is_active: true },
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

    const required = `${resource}:${action}`.toLowerCase();
    const permitted = new Set();
    for (const user of users) {
        if (collectPermissionKeysFromUser(user).has(required)) {
            permitted.add(user.user_id);
        }
    }
    return permitted;
}

async function userHasAutoPresentOnSchedule(userId) {
    return userHasPermission(userId, "event_schedules", "auto_present");
}

/**
 * Active users who have resource:action via roles or permission groups.
 */
async function listUsersWithPermission(resource, action, { search, page = 1, limit = 50 } = {}) {
    const { Op } = require("sequelize");
    const { parsePagination, buildMeta } = require("./pagination");
    const { page: p, limit: l, offset } = parsePagination({ page, limit });

    const users = await User.findAll({
        where: {
            is_active: true,
            deleted_at: null,
            ...(search
                ? {
                      [Op.or]: [
                          { full_name: { [Op.iLike]: `%${search}%` } },
                          { email: { [Op.iLike]: `%${search}%` } },
                      ],
                  }
                : {}),
        },
        attributes: [
            "user_id",
            "full_name",
            "email",
            "phone_number",
            "is_active",
            "structure_id",
            "department_id",
        ],
        include: [
            {
                model: Structure,
                as: "structure",
                attributes: ["structure_id", "name"],
                required: false,
            },
            {
                model: Department,
                as: "department",
                attributes: ["department_id", "name"],
                required: false,
            },
            {
                model: Role,
                as: "roles",
                through: { attributes: [] },
                attributes: ["role_id", "name"],
                required: false,
            },
        ],
        order: [["full_name", "ASC"]],
    });

    const required = `${resource}:${action}`.toLowerCase();
    const matched = [];
    for (const user of users) {
        const full = await getUserWithPermissionSources(user.user_id);
        if (!full) continue;
        if (!collectPermissionKeysFromUser(full).has(required)) continue;
        const plain = user.get({ plain: true });
        matched.push({
            user_id: plain.user_id,
            full_name: plain.full_name,
            email: plain.email,
            phone_number: plain.phone_number,
            is_active: plain.is_active,
            structure_id: plain.structure_id,
            department_id: plain.department_id,
            sector: plain.structure ? { name: plain.structure.name } : null,
            department: plain.department ? { name: plain.department.name } : null,
            roles: (plain.roles || []).map((r) => r.name),
        });
    }

    const total = matched.length;
    const data = matched.slice(offset, offset + l);
    return { data, meta: buildMeta(total, p, l) };
}

module.exports = {
    RECEIVE_SESSION_LINK_PERMISSION,
    AUTO_PRESENT_PERMISSION,
    getUserWithPermissionSources,
    collectPermissionKeysFromUser,
    getUserPermissionKeys,
    userHasPermission,
    userCanReceiveSessionLink,
    getUserIdsWithPermission,
    userHasAutoPresentOnSchedule,
    listUsersWithPermission,
};
