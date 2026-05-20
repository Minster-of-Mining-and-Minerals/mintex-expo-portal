"use strict";

const { v4: uuidv4 } = require("uuid");
const { IssueReportingGuideline } = require("../../models");

function toClientSection(row) {
  const plain = row.get ? row.get({ plain: true }) : row;
  return {
    guideline_id: plain.guideline_id,
    section: plain.title,
    intro: plain.intro || undefined,
    items: Array.isArray(plain.items) ? plain.items : [],
    sort_order: plain.sort_order,
    is_active: plain.is_active,
  };
}

const listGuidelines = async (req, res) => {
  try {
    const where = {};
    if (req.query.is_active !== undefined && req.query.is_active !== "") {
      where.is_active = req.query.is_active === "true";
    }
    const rows = await IssueReportingGuideline.findAll({
      where,
      order: [
        ["sort_order", "ASC"],
        ["title", "ASC"],
      ],
    });
    return res.status(200).json({
      success: true,
      data: rows.map(toClientSection),
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch reporting guidelines.",
    });
  }
};

/** Active sections for issue creation form (any authenticated user). */
const getActiveGuidelines = async (req, res) => {
  try {
    const rows = await IssueReportingGuideline.findAll({
      where: { is_active: true },
      order: [
        ["sort_order", "ASC"],
        ["title", "ASC"],
      ],
    });
    return res.status(200).json({
      success: true,
      data: rows.map((row) => {
        const s = toClientSection(row);
        return {
          section: s.section,
          intro: s.intro,
          items: s.items,
        };
      }),
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch active guidelines.",
    });
  }
};

const getGuidelineById = async (req, res) => {
  try {
    const row = await IssueReportingGuideline.findByPk(req.params.id);
    if (!row) {
      return res.status(404).json({
        success: false,
        message: "Guideline not found.",
      });
    }
    return res.status(200).json({ success: true, data: toClientSection(row) });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch guideline.",
    });
  }
};

const createGuideline = async (req, res) => {
  try {
    const row = await IssueReportingGuideline.create({
      guideline_id: uuidv4(),
      title: req.body.title,
      intro: req.body.intro ?? null,
      items: req.body.items ?? [],
      sort_order: req.body.sort_order ?? 0,
      is_active: req.body.is_active !== false,
      created_by: req.user?.user_id || null,
    });
    return res.status(201).json({
      success: true,
      message: "Reporting guideline created.",
      data: toClientSection(row),
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to create guideline.",
    });
  }
};

const updateGuideline = async (req, res) => {
  try {
    const row = await IssueReportingGuideline.findByPk(req.params.id);
    if (!row) {
      return res.status(404).json({
        success: false,
        message: "Guideline not found.",
      });
    }
    await row.update({
      ...(req.body.title !== undefined ? { title: req.body.title } : {}),
      ...(req.body.intro !== undefined ? { intro: req.body.intro } : {}),
      ...(req.body.items !== undefined ? { items: req.body.items } : {}),
      ...(req.body.sort_order !== undefined
        ? { sort_order: req.body.sort_order }
        : {}),
      ...(req.body.is_active !== undefined
        ? { is_active: req.body.is_active }
        : {}),
    });
    return res.status(200).json({
      success: true,
      message: "Reporting guideline updated.",
      data: toClientSection(row),
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to update guideline.",
    });
  }
};

const deleteGuideline = async (req, res) => {
  try {
    const row = await IssueReportingGuideline.findByPk(req.params.id);
    if (!row) {
      return res.status(404).json({
        success: false,
        message: "Guideline not found.",
      });
    }
    await row.update({ is_active: false });
    return res.status(200).json({
      success: true,
      message: "Reporting guideline deactivated.",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to deactivate guideline.",
    });
  }
};

const reorderGuidelines = async (req, res) => {
  try {
    const { items } = req.body;
    for (const item of items) {
      await IssueReportingGuideline.update(
        { sort_order: item.sort_order },
        { where: { guideline_id: item.guideline_id } }
      );
    }
    const rows = await IssueReportingGuideline.findAll({
      order: [
        ["sort_order", "ASC"],
        ["title", "ASC"],
      ],
    });
    return res.status(200).json({
      success: true,
      message: "Order updated.",
      data: rows.map(toClientSection),
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to reorder guidelines.",
    });
  }
};

module.exports = {
  listGuidelines,
  getActiveGuidelines,
  getGuidelineById,
  createGuideline,
  updateGuideline,
  deleteGuideline,
  reorderGuidelines,
};
