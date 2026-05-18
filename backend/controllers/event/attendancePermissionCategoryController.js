const { v4: uuidv4, validate: isUuid } = require("uuid");
const { AttendancePermissionCategory } = require("../../models");
const { Op } = require("sequelize");
const {
  parsePagination,
  buildMeta,
  buildSearchCondition,
} = require("../../utils/pagination");

const listCategories = async (req, res) => {
  try {
    const { search, is_active, include_inactive } = req.query;
    const { page, limit, offset } = parsePagination(req.query);

    const where = {};

    if (is_active === "true") {
      where.is_active = true;
    } else if (is_active === "false") {
      where.is_active = false;
    } else if (include_inactive !== "true") {
      where.is_active = true;
    }

    const searchCondition = buildSearchCondition(search, ["name", "description"], Op);
    if (searchCondition) {
      Object.assign(where, searchCondition);
    }

    const { count, rows: categories } =
      await AttendancePermissionCategory.findAndCountAll({
        where,
        order: [["sort_order", "ASC"], ["name", "ASC"]],
        limit,
        offset,
      });

    return res.status(200).json({
      success: true,
      message: "Categories fetched successfully",
      data: categories,
      meta: buildMeta(count, page, limit),
    });
  } catch (error) {
    console.error("Error listing categories:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch categories",
    });
  }
};

const createCategory = async (req, res) => {
  try {
    const { name, description, sort_order } = req.body;
    const trimmedName = String(name || "").trim();
    if (!trimmedName) {
      return res.status(400).json({
        success: false,
        message: "Category name is required",
      });
    }

    const existing = await AttendancePermissionCategory.findOne({
      where: { name: trimmedName },
    });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: "A category with this name already exists",
      });
    }

    const category = await AttendancePermissionCategory.create({
      category_id: uuidv4(),
      name: trimmedName,
      description: description?.trim() || null,
      sort_order: sort_order ?? 0,
      is_active: true,
    });

    return res.status(201).json({
      success: true,
      message: "Category created successfully",
      data: category,
    });
  } catch (error) {
    console.error("Error creating category:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to create category",
    });
  }
};

const updateCategory = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isUuid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid category ID",
      });
    }

    const category = await AttendancePermissionCategory.findByPk(id);
    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Category not found",
      });
    }

    const { name, description, sort_order, is_active } = req.body;
    const updates = {};

    if (name !== undefined) {
      const trimmedName = String(name).trim();
      if (!trimmedName) {
        return res.status(400).json({
          success: false,
          message: "Category name cannot be empty",
        });
      }
      const duplicate = await AttendancePermissionCategory.findOne({
        where: {
          name: trimmedName,
          category_id: { [Op.ne]: id },
        },
      });
      if (duplicate) {
        return res.status(409).json({
          success: false,
          message: "A category with this name already exists",
        });
      }
      updates.name = trimmedName;
    }
    if (description !== undefined) {
      updates.description = description?.trim() || null;
    }
    if (sort_order !== undefined) updates.sort_order = sort_order;
    if (is_active !== undefined) updates.is_active = Boolean(is_active);

    await category.update(updates);

    return res.status(200).json({
      success: true,
      message: "Category updated successfully",
      data: category,
    });
  } catch (error) {
    console.error("Error updating category:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update category",
    });
  }
};

const deleteCategory = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isUuid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid category ID",
      });
    }

    const category = await AttendancePermissionCategory.findByPk(id);
    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Category not found",
      });
    }

    await category.update({ is_active: false });

    return res.status(200).json({
      success: true,
      message: "Category deactivated successfully",
      data: category,
    });
  } catch (error) {
    console.error("Error deleting category:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to delete category",
    });
  }
};

module.exports = {
  listCategories,
  createCategory,
  updateCategory,
  deleteCategory,
};
