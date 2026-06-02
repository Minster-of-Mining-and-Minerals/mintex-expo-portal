"use strict";

const { v4: uuidv4 } = require("uuid");
const { Op } = require("sequelize");
const { IssueCategory, Issue } = require("../../models");

const listCategories = async (req, res) => {
  try {
    const where = {};
    if (req.query.is_active !== undefined && req.query.is_active !== "") {
      where.is_active = req.query.is_active === "true";
    }
    const rows = await IssueCategory.findAll({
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
      message: error.message || "Failed to fetch issue categories.",
    });
  }
};

const getCategoryById = async (req, res) => {
  try {
    const row = await IssueCategory.findByPk(req.params.id);
    if (!row) {
      return res.status(404).json({ success: false, message: "Issue category not found." });
    }
    return res.status(200).json({ success: true, data: row });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch issue category.",
    });
  }
};

const createCategory = async (req, res) => {
  try {
    const existing = await IssueCategory.findOne({ where: { code: req.body.code } });
    if (existing) {
      return res.status(400).json({
        success: false,
        message: "Issue category code already exists.",
      });
    }
    const row = await IssueCategory.create({
      issue_category_id: uuidv4(),
      ...req.body,
      created_by: req.user?.user_id || null,
    });
    return res.status(201).json({
      success: true,
      message: "Issue category created.",
      data: row,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to create issue category.",
    });
  }
};

const updateCategory = async (req, res) => {
  try {
    const row = await IssueCategory.findByPk(req.params.id);
    if (!row) {
      return res.status(404).json({ success: false, message: "Issue category not found." });
    }
    if (req.body.code && req.body.code !== row.code) {
      const dup = await IssueCategory.findOne({ where: { code: req.body.code } });
      if (dup) {
        return res.status(400).json({
          success: false,
          message: "Issue category code already exists.",
        });
      }
    }
    await row.update(req.body);
    return res.status(200).json({
      success: true,
      message: "Issue category updated.",
      data: row,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to update issue category.",
    });
  }
};

const deleteCategory = async (req, res) => {
  try {
    const row = await IssueCategory.findByPk(req.params.id);
    if (!row) {
      return res.status(404).json({ success: false, message: "Issue category not found." });
    }
    const inUse = await Issue.count({
      where: { issue_category_id: row.issue_category_id, status: { [Op.notIn]: ["CLOSED"] } },
    });
    if (inUse > 0) {
      return res.status(400).json({
        success: false,
        message: "Cannot delete category while open issues use it. Deactivate instead.",
      });
    }
    await row.update({ is_active: false });
    return res.status(200).json({
      success: true,
      message: "Issue category deactivated.",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to delete issue category.",
    });
  }
};

const reorderCategories = async (req, res) => {
  try {
    for (const item of req.body.items) {
      await IssueCategory.update(
        { sort_order: item.sort_order },
        { where: { issue_category_id: item.issue_category_id } }
      );
    }
    const rows = await IssueCategory.findAll({
      order: [["sort_order", "ASC"]],
    });
    return res.status(200).json({
      success: true,
      message: "Issue categories reordered.",
      data: rows,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to reorder issue categories.",
    });
  }
};

module.exports = {
  listCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,
  reorderCategories,
};
