const { validate: isUuid } = require("uuid");
const { AttendancePermissionCategory } = require("../../models");
const {
  grantOrUpdateParticipantAbsencePermission,
  userHasPermission,
} = require("../../services/absencePermissionService");

const grantParticipantAbsencePermission = async (req, res) => {
  try {
    const { participantId } = req.params;
    const { category_id, description } = req.body;

    if (!isUuid(participantId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid participant ID format",
      });
    }

    if (!userHasPermission(req, "absence_permission", "grant")) {
      return res.status(403).json({
        success: false,
        message: "Access denied: absence_permission:grant required",
      });
    }

    if (!isUuid(category_id)) {
      return res.status(400).json({
        success: false,
        message: "category_id must be a valid UUID",
      });
    }

    const data = await grantOrUpdateParticipantAbsencePermission({
      participantId,
      categoryId: category_id,
      description,
      grantedByUserId: req.user.user_id,
    });

    return res.status(200).json({
      success: true,
      message: "Absence permission saved successfully",
      data,
    });
  } catch (error) {
    console.error("Error saving absence permission:", error);
    return res.status(error.status || 500).json({
      success: false,
      message: error.message || "Failed to save absence permission",
    });
  }
};

const listAbsencePermissionCategories = async (req, res) => {
  try {
    const canView =
      userHasPermission(req, "absence_permission", "read") ||
      userHasPermission(req, "absence_permission", "grant") ||
      userHasPermission(req, "attendance_permission_category", "read");

    if (!canView) {
      return res.status(403).json({
        success: false,
        message: "Access denied",
      });
    }

    const categories = await AttendancePermissionCategory.findAll({
      where: { is_active: true },
      order: [["sort_order", "ASC"], ["name", "ASC"]],
      attributes: ["category_id", "name", "description", "sort_order"],
    });

    return res.status(200).json({
      success: true,
      message: "Categories fetched successfully",
      data: categories,
    });
  } catch (error) {
    console.error("Error listing categories:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch categories",
    });
  }
};

module.exports = {
  grantParticipantAbsencePermission,
  listAbsencePermissionCategories,
};
