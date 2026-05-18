const { Permission, PermissionGroup, StructurePermissionGroup, PermissionGroupPermission } = require("../../models");
const { Op } = require("sequelize");
const {
  parsePagination,
  buildMeta,
  buildSearchCondition,
  mergeWhere,
} = require("../../utils/pagination");

// ====== Get all permissions ======
const getPermissions = async (req, res) => {
  try {
    const { search } = req.query;
    const { page, limit, offset } = parsePagination(req.query, { defaultLimit: 50, maxLimit: 500 });
    const targetStructureId = req.user?.structure_id;
    let whereClause = {};

    if (targetStructureId) {
      const structureGroups = await StructurePermissionGroup.findAll({
        where: { structure_id: targetStructureId },
        attributes: ["permission_group_id"],
      });

      const groupIds = structureGroups.map((sg) => sg.permission_group_id);

      const groupPerms = await PermissionGroupPermission.findAll({
        where: { permission_group_id: { [Op.in]: groupIds } },
        attributes: ["permission_id"],
      });

      const permissionIds = [...new Set(groupPerms.map((gp) => gp.permission_id))];
      whereClause.permission_id = { [Op.in]: permissionIds };
    }

    const searchCond = buildSearchCondition(search, ["resource", "action", "description"], Op);
    whereClause = mergeWhere(whereClause, searchCond);

    const { count, rows: permissions } = await Permission.findAndCountAll({
      where: whereClause,
      order: [["resource", "ASC"], ["action", "ASC"]],
      limit,
      offset,
    });

    res.status(200).json({
      success: true,
      message: "Permissions fetched successfully.",
      data: permissions,
      meta: buildMeta(count, page, limit),
    });
  } catch (error) {
    console.error("Error fetching permissions:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// ====== Activate permission ======
const activatePermission = async (req, res) => {
  try {
    const { permission_id } = req.params;

    const permission = await Permission.findByPk(permission_id);
    if (!permission) {
      return res
        .status(404)
        .json({ success: false, message: "Permission not found." });
    }

    permission.is_active = true;
    await permission.save();

    res.status(200).json({
      success: true,
      message: "Permission activated successfully.",
      data: permission,
    });
  } catch (error) {
    console.error("Error activating permission:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// ====== Deactivate permission ======
const deactivatePermission = async (req, res) => {
  try {
    const { permission_id } = req.params;

    const permission = await Permission.findByPk(permission_id);
    if (!permission) {
      return res
        .status(404)
        .json({ success: false, message: "Permission not found." });
    }

    permission.is_active = false;
    await permission.save();

    res.status(200).json({
      success: true,
      message: "Permission deactivated successfully.",
      data: permission,
    });
  } catch (error) {
    console.error("Error deactivating permission:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// ====== Toggle permission ======
const togglePermission = async (req, res) => {
  try {
    const { permission_id } = req.params;

    const permission = await Permission.findByPk(permission_id);
    if (!permission) {
      return res
        .status(404)
        .json({ success: false, message: "Permission not found." });
    }

    permission.is_active = !permission.is_active;
    await permission.save();

    res.status(200).json({
      success: true,
      message: `Permission ${permission.is_active ? "activated" : "deactivated"
        } successfully.`,
      data: permission,
    });
  } catch (error) {
    console.error("Error toggling permission:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getPermissions,
  activatePermission,
  deactivatePermission,
  togglePermission,
};
