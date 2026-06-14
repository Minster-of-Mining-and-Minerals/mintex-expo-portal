"use strict";

const {
    PermissionGroup,
    Permission,
    User,
    Structure,
    Attachment,
    PermissionGroupPermission,
    UserPermissionGroup,
    StructurePermissionGroup,
} = require("../../models");
const {
    formatUserWithProfileImage,
    getProfileImageInclude,
} = require("../../utils/userProfileImage");

const { v4: uuidv4 } = require("uuid");
const { Op } = require("sequelize");
const {
    parsePagination,
    buildMeta,
    buildSearchCondition,
    mergeWhere,
} = require("../../utils/pagination");
const {
    sendAccountCredentialsForUsers,
} = require("../../services/userAccountCredentialsService");

/**
 * =================== CREATE ===================
 */
const createPermissionGroup = async (req, res) => {
    const t = await PermissionGroup.sequelize.transaction();
    try {
        const { name, description, permission_ids } = req.body;

        const group = await PermissionGroup.create({
            permission_group_id: uuidv4(),
            name,
            description,
            is_active: true,
        }, { transaction: t });

        if (permission_ids && permission_ids.length > 0) {
            const records = permission_ids.map((pid) => ({
                permission_group_id: group.permission_group_id,
                permission_id: pid,
                created_at: new Date(),
            }));
            await PermissionGroupPermission.bulkCreate(records, { transaction: t });
        }

        await t.commit();

        return res.status(201).json({
            message: "Permission group created",
            data: group,
        });
    } catch (error) {
        if (!t.finished) await t.rollback();
        return res.status(500).json({ error: error.message });
    }
};

/**
 * =================== GET ALL ===================
 */
const getPermissionGroups = async (req, res) => {
    try {
        const { structure_id, search, is_active } = req.query;
        const { page, limit, offset } = parsePagination(req.query);
        const targetStructureId = structure_id || req.user?.structure_id;

        const where = {};
        if (is_active !== undefined && is_active !== "") {
            where.is_active = is_active === "true";
        }
        let whereClause = mergeWhere(
            where,
            buildSearchCondition(search, ["name", "description"], Op)
        );

        const include = [
            { model: Permission, as: "permissions" },
            { model: User, as: "users" },
            {
                model: Structure,
                as: "structures",
                required: targetStructureId ? true : false,
                ...(targetStructureId && { where: { structure_id: targetStructureId } }),
            },
        ];

        const { count, rows: groups } = await PermissionGroup.findAndCountAll({
            where: whereClause,
            include,
            limit,
            offset,
            distinct: true,
        });

        return res.json({
            success: true,
            data: groups,
            meta: buildMeta(count, page, limit),
        });
    } catch (error) {
        return res.status(500).json({ error: error.message });
    }
};

/**
 * =================== GET BY ID ===================
 */
const getPermissionGroupById = async (req, res) => {
    try {
        const { id } = req.params;
        const group = await PermissionGroup.findByPk(id, {
            include: [
                { model: Permission, as: "permissions" },
                {
                    model: User,
                    as: "users",
                    include: [getProfileImageInclude(Attachment)],
                },
                { model: Structure, as: "structures" },
            ],
        });

        if (!group) {
            return res.status(404).json({ message: "Not found" });
        }

        const data = group.get({ plain: true });
        if (Array.isArray(data.users)) {
            data.users = data.users.map((u) => formatUserWithProfileImage(u));
        }

        return res.json({ data });
    } catch (error) {
        return res.status(500).json({ error: error.message });
    }
};

/**
 * =================== UPDATE ===================
 */
const updatePermissionGroup = async (req, res) => {
    const t = await PermissionGroup.sequelize.transaction();
    try {
        const { id } = req.params;
        const { name, description, permission_ids, is_active } = req.body;

        const group = await PermissionGroup.findByPk(id, { transaction: t });

        if (!group) {
            await t.rollback();
            return res.status(404).json({ message: "Not found" });
        }

        await group.update({
            name: name || group.name,
            description: description || group.description,
            is_active: is_active !== undefined ? is_active : group.is_active,
        }, { transaction: t });

        if (Array.isArray(permission_ids)) {
            // Remove existing permissions
            await PermissionGroupPermission.destroy({
                where: { permission_group_id: id },
                transaction: t,
            });

            // Add new permissions
            if (permission_ids.length > 0) {
                const records = permission_ids.map((pid) => ({
                    permission_group_id: id,
                    permission_id: pid,
                    created_at: new Date(),
                }));
                await PermissionGroupPermission.bulkCreate(records, { transaction: t });
            }
        }

        await t.commit();

        return res.json({ message: "Updated", data: group });
    } catch (error) {
        if (!t.finished) await t.rollback();
        return res.status(500).json({ error: error.message });
    }
};

/**
 * =================== DELETE ===================
 */
const deletePermissionGroup = async (req, res) => {
    try {
        const { id } = req.params;

        const group = await PermissionGroup.findByPk(id);

        if (!group) {
            return res.status(404).json({ message: "Not found" });
        }

        await group.destroy();

        return res.json({ message: "Deleted" });
    } catch (error) {
        return res.status(500).json({ error: error.message });
    }
};

/**
 * =================== ADD PERMISSIONS ===================
 */
const addPermissionsToGroup = async (req, res) => {
    try {
        const { permission_group_id, permission_ids } = req.body;

        const records = permission_ids.map((pid) => ({
            permission_group_id,
            permission_id: pid,
            created_at: new Date(),
        }));

        await PermissionGroupPermission.bulkCreate(records);

        return res.json({ message: "Permissions added" });
    } catch (error) {
        return res.status(500).json({ error: error.message });
    }
};

/**
 * =================== REMOVE PERMISSION ===================
 */
const removePermissionFromGroup = async (req, res) => {
    try {
        const { permission_group_id, permission_id } = req.body;

        await PermissionGroupPermission.destroy({
            where: { permission_group_id, permission_id },
        });

        return res.json({ message: "Permission removed" });
    } catch (error) {
        return res.status(500).json({ error: error.message });
    }
};
// USER GROUP ADD AND REMOVE
const addUsersToGroup = async (req, res) => {
    try {
        const { permission_group_id, user_ids } = req.body;

        const records = user_ids.map((uid) => ({
            id: uuidv4(),
            user_id: uid,
            permission_group_id,
        }));

        await UserPermissionGroup.bulkCreate(records);

        await sendAccountCredentialsForUsers(user_ids, {
            createdBy: req.user?.user_id,
        });

        return res.json({ message: "Users added" });
    } catch (error) {
        return res.status(500).json({ error: error.message });
    }
};

const removeUserFromGroup = async (req, res) => {
    try {
        const { permission_group_id, user_id } = req.body;

        await UserPermissionGroup.destroy({
            where: { permission_group_id, user_id },
        });

        return res.json({ message: "User removed" });
    } catch (error) {
        return res.status(500).json({ error: error.message });
    }
};
// Attach / Detach Structures
const addStructuresToGroup = async (req, res) => {
    try {
        const { permission_group_id, structure_ids } = req.body;

        const records = structure_ids.map((sid) => ({
            id: uuidv4(),
            structure_id: sid,
            permission_group_id,
        }));

        await StructurePermissionGroup.bulkCreate(records);

        return res.json({ message: "Structures added" });
    } catch (error) {
        return res.status(500).json({ error: error.message });
    }
};

const removeStructureFromGroup = async (req, res) => {
    try {
        const { permission_group_id, structure_id } = req.body;

        await StructurePermissionGroup.destroy({
            where: { permission_group_id, structure_id },
        });

        return res.json({ message: "Structure removed" });
    } catch (error) {
        return res.status(500).json({ error: error.message });
    }
};
module.exports = {
    createPermissionGroup,
    getPermissionGroups,
    getPermissionGroupById,
    updatePermissionGroup,
    deletePermissionGroup,
    addPermissionsToGroup,
    removePermissionFromGroup,
    addUsersToGroup,
    removeUserFromGroup,
    addStructuresToGroup,
    removeStructureFromGroup,
};
