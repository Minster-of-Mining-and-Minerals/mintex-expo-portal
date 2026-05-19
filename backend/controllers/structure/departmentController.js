"use strict";

const {
  Department,
  Structure,
  User,
  sequelize,
} = require("../../models");
const { v4: uuidv4, validate: isUuid } = require("uuid");
const { Op } = require("sequelize");
const {
  getDescendantDepartmentIds,
  isDepartmentAncestorOrSelf,
} = require("../../utils/departmentTree");
const {
  parsePagination,
  buildMeta,
  buildSearchCondition,
  mergeWhere,
} = require("../../utils/pagination");

async function assertStructureExists(structureId, transaction) {
  const structure = await Structure.findByPk(structureId, { transaction });
  if (!structure) {
    const err = new Error("Structure not found.");
    err.status = 404;
    throw err;
  }
  return structure;
}

async function assertParentValid(structureId, parentId, transaction) {
  if (!parentId) return null;
  const parent = await Department.findOne({
    where: { department_id: parentId, structure_id: structureId },
    transaction,
  });
  if (!parent) {
    const err = new Error(
      "Parent department must belong to the same structure."
    );
    err.status = 400;
    throw err;
  }
  return parent;
}

async function assertSingleRoot(
  structureId,
  parentId,
  excludeDepartmentId,
  transaction
) {
  if (parentId) return;
  const where = {
    structure_id: structureId,
    parent_id: null,
    is_active: true,
  };
  if (excludeDepartmentId) {
    where.department_id = { [Op.ne]: excludeDepartmentId };
  }
  const existingRoot = await Department.findOne({ where, transaction });
  if (existingRoot) {
    const err = new Error(
      "Only one root department is allowed per structure. Add child departments under the root."
    );
    err.status = 400;
    throw err;
  }
}

const createDepartment = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { structure_id, name, parent_id, level } = req.body;
    const normalizedParent = parent_id || null;

    await assertStructureExists(structure_id, t);
    await assertSingleRoot(structure_id, normalizedParent, null, t);
    const parentDept = await assertParentValid(
      structure_id,
      normalizedParent,
      t
    );

    const existing = await Department.findOne({
      where: {
        structure_id,
        parent_id: normalizedParent,
        name,
      },
      transaction: t,
    });
    if (existing) {
      await t.rollback();
      return res.status(400).json({
        success: false,
        message:
          "A department with this name already exists under the same parent.",
      });
    }

    const computedLevel = parentDept ? parentDept.level + 1 : level || 1;

    const department = await Department.create(
      {
        department_id: uuidv4(),
        structure_id,
        name,
        parent_id: normalizedParent,
        level: computedLevel,
        is_active: true,
      },
      { transaction: t }
    );

    await t.commit();
    return res.status(201).json({
      success: true,
      message: "Department created",
      data: department,
    });
  } catch (error) {
    await t.rollback();
    const status = error.status || 500;
    return res.status(status).json({
      success: false,
      message: error.message || "Failed to create department",
    });
  }
};

const getDepartments = async (req, res) => {
  try {
    const { structure_id, is_active, search, parent_id } = req.query;
    const { page, limit, offset } = parsePagination(req.query);

    let where = {};

    if (structure_id) {
      await assertStructureExists(structure_id);
      where.structure_id = structure_id;
    }

    if (is_active !== undefined && is_active !== "") {
      where.is_active = is_active === "true";
    }

    if (parent_id) {
      if (!structure_id) {
        return res.status(400).json({
          success: false,
          message: "structure_id is required when filtering by parent_id.",
        });
      }
      const ids = await getDescendantDepartmentIds(parent_id, structure_id);
      where.department_id = { [Op.in]: ids };
    }

    const searchCond = buildSearchCondition(search, ["name"], Op);
    where = mergeWhere(where, searchCond);

    const includes = [
      { model: Department, as: "parent", attributes: ["department_id", "name"] },
    ];

    if (!structure_id) {
      includes.push({
        model: Structure,
        as: "structure",
        attributes: ["structure_id", "name"],
      });
    } else {
      includes.push({
        model: User,
        as: "users",
        attributes: ["user_id", "full_name", "email", "is_active"],
      });
    }

    const { count, rows } = await Department.findAndCountAll({
      where,
      include: includes,
      order: [
        ["level", "ASC"],
        ["name", "ASC"],
      ],
      limit,
      offset,
      distinct: true,
    });

    return res.json({
      success: true,
      data: rows,
      meta: buildMeta(count, page, limit),
    });
  } catch (error) {
    const status = error.status || 500;
    return res.status(status).json({
      success: false,
      message: error.message || "Failed to fetch departments",
    });
  }
};

const getDepartmentById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isUuid(id)) {
      return res.status(400).json({ success: false, message: "Invalid ID" });
    }

    const department = await Department.findByPk(id, {
      include: [
        { model: Structure, as: "structure", attributes: ["structure_id", "name"] },
        { model: Department, as: "parent" },
        { model: Department, as: "children" },
        {
          model: User,
          as: "users",
          attributes: { exclude: ["password"] },
        },
      ],
    });

    if (!department) {
      return res.status(404).json({ success: false, message: "Not found" });
    }

    return res.json({ success: true, data: department });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

const updateDepartment = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { id } = req.params;
    if (!isUuid(id)) {
      await t.rollback();
      return res.status(400).json({ success: false, message: "Invalid ID" });
    }

    const department = await Department.findByPk(id, { transaction: t });
    if (!department) {
      await t.rollback();
      return res.status(404).json({ success: false, message: "Not found" });
    }

    const updates = { ...req.body };
    if (updates.parent_id === "") updates.parent_id = null;

    if (updates.parent_id !== undefined) {
      await assertSingleRoot(
        department.structure_id,
        updates.parent_id,
        id,
        t
      );
      if (updates.parent_id) {
        await assertParentValid(
          department.structure_id,
          updates.parent_id,
          t
        );
        const cycle = await isDepartmentAncestorOrSelf(
          id,
          updates.parent_id,
          department.structure_id
        );
        if (cycle) {
          await t.rollback();
          return res.status(400).json({
            success: false,
            message: "Cannot set parent to self or a descendant department.",
          });
        }
      }
    }

    if (updates.name) {
      const parentForUnique =
        updates.parent_id !== undefined
          ? updates.parent_id
          : department.parent_id;
      const duplicate = await Department.findOne({
        where: {
          structure_id: department.structure_id,
          parent_id: parentForUnique,
          name: updates.name,
          department_id: { [Op.ne]: id },
        },
        transaction: t,
      });
      if (duplicate) {
        await t.rollback();
        return res.status(400).json({
          success: false,
          message:
            "A department with this name already exists under the same parent.",
        });
      }
    }

    if (updates.parent_id !== undefined) {
      if (updates.parent_id) {
        const parentDept = await Department.findByPk(updates.parent_id, {
          transaction: t,
        });
        updates.level = (parentDept?.level || 0) + 1;
      } else if (updates.level === undefined) {
        updates.level = 1;
      }
    }

    await department.update(updates, { transaction: t });
    await t.commit();

    return res.json({
      success: true,
      message: "Department updated",
      data: department,
    });
  } catch (error) {
    await t.rollback();
    const status = error.status || 500;
    return res.status(status).json({
      success: false,
      message: error.message || "Failed to update department",
    });
  }
};

const deleteDepartment = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { id } = req.params;
    if (!isUuid(id)) {
      await t.rollback();
      return res.status(400).json({ success: false, message: "Invalid ID" });
    }

    const department = await Department.findByPk(id, { transaction: t });
    if (!department) {
      await t.rollback();
      return res.status(404).json({ success: false, message: "Not found" });
    }

    const childCount = await Department.count({
      where: { parent_id: id, is_active: true },
      transaction: t,
    });
    if (childCount > 0) {
      await t.rollback();
      return res.status(400).json({
        success: false,
        message: "Cannot deactivate a department that has active child departments.",
      });
    }

    await department.update({ is_active: false }, { transaction: t });

    await User.update(
      { department_id: null },
      { where: { department_id: id }, transaction: t }
    );

    await t.commit();
    return res.json({
      success: true,
      message: "Department deactivated successfully",
    });
  } catch (error) {
    await t.rollback();
    return res.status(500).json({ success: false, message: error.message });
  }
};

const assignUsersToDepartment = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { department_id, user_ids } = req.body;

    const department = await Department.findByPk(department_id, {
      transaction: t,
    });
    if (!department || !department.is_active) {
      await t.rollback();
      return res.status(404).json({
        success: false,
        message: "Department not found or inactive",
      });
    }

    const users = await User.findAll({
      where: { user_id: { [Op.in]: user_ids } },
      transaction: t,
    });

    if (users.length !== user_ids.length) {
      await t.rollback();
      return res.status(400).json({
        success: false,
        message: "One or more users were not found.",
      });
    }

    const invalid = users.filter(
      (u) => u.structure_id !== department.structure_id
    );
    if (invalid.length) {
      await t.rollback();
      return res.status(400).json({
        success: false,
        message:
          "Users must belong to the same structure as the department before assignment.",
      });
    }

    const alreadyAssigned = users.filter(
      (u) => u.department_id === department_id
    );
    if (alreadyAssigned.length) {
      await t.rollback();
      return res.status(400).json({
        success: false,
        message:
          "One or more users are already assigned to this department.",
      });
    }

    await User.update(
      { department_id },
      { where: { user_id: { [Op.in]: user_ids } }, transaction: t }
    );

    await t.commit();
    return res.json({
      success: true,
      message: "Users assigned to department",
    });
  } catch (error) {
    await t.rollback();
    return res.status(500).json({ success: false, message: error.message });
  }
};

const removeUserFromDepartment = async (req, res) => {
  try {
    const { user_id } = req.body;
    await User.update({ department_id: null }, { where: { user_id } });
    return res.json({
      success: true,
      message: "User removed from department",
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  createDepartment,
  getDepartments,
  getDepartmentById,
  updateDepartment,
  deleteDepartment,
  assignUsersToDepartment,
  removeUserFromDepartment,
};
