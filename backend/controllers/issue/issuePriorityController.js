"use strict";

const { v4: uuidv4 } = require("uuid");
const { IssuePriority, Issue, Department, Structure } = require("../../models");
const { Op } = require("sequelize");
const { buildPrioritySnapshot, simulateEscalationPath } = require("../../utils/issueEscalationEngine");

const listPriorities = async (req, res) => {
  try {
    const where = {};
    if (req.query.is_active !== undefined && req.query.is_active !== "") {
      where.is_active = req.query.is_active === "true";
    }
    const rows = await IssuePriority.findAll({
      where,
      order: [
        ["sort_order", "ASC"],
        ["name", "ASC"],
      ],
    });
    return res.status(200).json({ success: true, data: rows });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch priorities.",
    });
  }
};

const getPriorityById = async (req, res) => {
  try {
    const row = await IssuePriority.findByPk(req.params.id);
    if (!row) {
      return res.status(404).json({ success: false, message: "Priority not found." });
    }
    return res.status(200).json({ success: true, data: row });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch priority.",
    });
  }
};

const createPriority = async (req, res) => {
  try {
    const existing = await IssuePriority.findOne({ where: { code: req.body.code } });
    if (existing) {
      return res.status(400).json({
        success: false,
        message: "Priority code already exists.",
      });
    }
    const row = await IssuePriority.create({
      priority_id: uuidv4(),
      ...req.body,
      created_by: req.user?.user_id || null,
    });
    return res.status(201).json({
      success: true,
      message: "Priority created.",
      data: row,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to create priority.",
    });
  }
};

const updatePriority = async (req, res) => {
  try {
    const row = await IssuePriority.findByPk(req.params.id);
    if (!row) {
      return res.status(404).json({ success: false, message: "Priority not found." });
    }
    if (req.body.code && req.body.code !== row.code) {
      const dup = await IssuePriority.findOne({ where: { code: req.body.code } });
      if (dup) {
        return res.status(400).json({
          success: false,
          message: "Priority code already exists.",
        });
      }
    }
    await row.update(req.body);
    return res.status(200).json({
      success: true,
      message: "Priority updated.",
      data: row,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to update priority.",
    });
  }
};

const deletePriority = async (req, res) => {
  try {
    const row = await IssuePriority.findByPk(req.params.id);
    if (!row) {
      return res.status(404).json({ success: false, message: "Priority not found." });
    }
    const inUse = await Issue.count({
      where: { priority_id: row.priority_id, status: { [Op.notIn]: ["CLOSED"] } },
    });
    if (inUse > 0) {
      return res.status(400).json({
        success: false,
        message: "Cannot delete priority while open issues use it. Deactivate instead.",
      });
    }
    await row.update({ is_active: false });
    return res.status(200).json({
      success: true,
      message: "Priority deactivated.",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to delete priority.",
    });
  }
};

const reorderPriorities = async (req, res) => {
  try {
    for (const item of req.body.items) {
      await IssuePriority.update(
        { sort_order: item.sort_order },
        { where: { priority_id: item.priority_id } }
      );
    }
    const rows = await IssuePriority.findAll({
      order: [["sort_order", "ASC"]],
    });
    return res.status(200).json({
      success: true,
      message: "Priorities reordered.",
      data: rows,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to reorder priorities.",
    });
  }
};

async function enrichEscalationPath(path) {
  const enriched = [];
  for (const step of path) {
    const [toDept, toStruct] = await Promise.all([
      step.to_department_id
        ? Department.findByPk(step.to_department_id, {
            attributes: ["department_id", "name"],
          })
        : null,
      Structure.findByPk(step.to_structure_id, {
        attributes: ["structure_id", "name"],
      }),
    ]);
    enriched.push({
      ...step,
      to_department_name: toDept?.name || null,
      to_structure_name: toStruct?.name || null,
    });
  }
  return enriched;
}

const previewEscalationFlow = async (req, res) => {
  try {
    const { structure_id, department_id, priority_id, priority_config } = req.body;

    let snapshot = null;
    if (priority_config && Object.keys(priority_config).length) {
      const normalized = { ...priority_config };
      if (normalized.target_structure_id === "") normalized.target_structure_id = null;
      if (normalized.target_department_id === "") normalized.target_department_id = null;
      snapshot = buildPrioritySnapshot(normalized);
    } else if (priority_id) {
      const priority = await IssuePriority.findByPk(priority_id);
      snapshot = buildPrioritySnapshot(priority);
    }

    const path = await simulateEscalationPath(
      {
        current_assigned_structure_id: structure_id,
        current_assigned_department_id: department_id,
      },
      snapshot
    );
    const enrichedPath = await enrichEscalationPath(path);

    const [startDept, startStruct] = await Promise.all([
      Department.findByPk(department_id, { attributes: ["department_id", "name"] }),
      Structure.findByPk(structure_id, { attributes: ["structure_id", "name"] }),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        snapshot,
        path: enrichedPath,
        start: {
          structure_id,
          department_id,
          structure_name: startStruct?.name,
          department_name: startDept?.name,
        },
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to preview escalation flow.",
    });
  }
};

module.exports = {
  listPriorities,
  getPriorityById,
  createPriority,
  updatePriority,
  deletePriority,
  reorderPriorities,
  previewEscalationFlow,
};
