"use strict";

const {
  SponsorBenefitFulfillment,
  Registration,
  Event,
  SponsorshipLevel,
  User,
  sequelize,
} = require("../../models");
const { v4: uuidv4 } = require("uuid");
const { Op } = require("sequelize");
const { parsePagination, buildMeta } = require("../../utils/pagination");

/**
 * List sponsorship benefit fulfillments
 */
const listFulfillments = async (req, res) => {
  try {
    const { event_id, status, category, search } = req.query;
    const { page, limit, offset } = parsePagination(req.query);

    const where = {};
    if (event_id) where.event_id = event_id;
    if (status) where.status = status;
    if (category) where.benefit_category = category;
    if (search) {
      where[Op.or] = [
        { sponsor_name: { [Op.iLike]: `%${search}%` } },
        { benefit_name: { [Op.iLike]: `%${search}%` } },
      ];
    }

    const { count, rows } = await SponsorBenefitFulfillment.findAndCountAll({
      where,
      include: [
        { model: Event, as: "event", attributes: ["event_id", "title", "edition"] },
        { model: Registration, as: "registration", attributes: ["id", "applicant_company", "applicant_name", "status"] },
        { model: User, as: "assignedTo", attributes: ["user_id", "name", "email"] },
        { model: User, as: "verifiedBy", attributes: ["user_id", "name", "email"] },
      ],
      order: [["created_at", "DESC"]],
      limit,
      offset,
    });

    return res.status(200).json({
      success: true,
      data: rows,
      meta: buildMeta(count, page, limit),
    });
  } catch (error) {
    console.error("Error in listFulfillments:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Create a new sponsorship benefit deliverable
 */
const createFulfillment = async (req, res) => {
  try {
    const {
      event_id,
      registration_id,
      sponsorship_level_id,
      sponsor_name,
      benefit_name,
      benefit_category = "BRANDING",
      assigned_to_user_id,
      deadline_date,
      notes,
    } = req.body;

    if (!event_id || !registration_id || !benefit_name || !sponsor_name) {
      return res.status(400).json({
        success: false,
        message: "event_id, registration_id, sponsor_name, and benefit_name are required",
      });
    }

    const fulfillment = await SponsorBenefitFulfillment.create({
      id: uuidv4(),
      event_id,
      registration_id,
      sponsorship_level_id: sponsorship_level_id || null,
      sponsor_name,
      benefit_name,
      benefit_category,
      assigned_to_user_id: assigned_to_user_id || null,
      deadline_date: deadline_date || null,
      status: "PENDING",
      notes,
    });

    return res.status(201).json({
      success: true,
      message: "Sponsorship benefit deliverable created successfully",
      data: fulfillment,
    });
  } catch (error) {
    console.error("Error in createFulfillment:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Update deliverable progress or verify completion
 */
const updateFulfillmentStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, evidence_url, evidence_notes, assigned_to_user_id, deadline_date, notes } = req.body;

    const fulfillment = await SponsorBenefitFulfillment.findByPk(id);
    if (!fulfillment) {
      return res.status(404).json({ success: false, message: "Benefit fulfillment record not found" });
    }

    const validStatuses = ["PENDING", "IN_PROGRESS", "SUBMITTED_FOR_REVIEW", "VERIFIED", "COMPLETED", "CANCELLED"];
    if (status && !validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Must be one of: ${validStatuses.join(", ")}`,
      });
    }

    if (status) fulfillment.status = status;
    if (evidence_url !== undefined) fulfillment.evidence_url = evidence_url;
    if (evidence_notes !== undefined) fulfillment.evidence_notes = evidence_notes;
    if (assigned_to_user_id !== undefined) fulfillment.assigned_to_user_id = assigned_to_user_id;
    if (deadline_date !== undefined) fulfillment.deadline_date = deadline_date;
    if (notes !== undefined) fulfillment.notes = notes;

    if (status === "VERIFIED" || status === "COMPLETED") {
      fulfillment.verified_by_user_id = req.user?.user_id || null;
      fulfillment.verified_at = new Date();
    }

    await fulfillment.save();

    return res.status(200).json({
      success: true,
      message: "Benefit fulfillment status updated successfully",
      data: fulfillment,
    });
  } catch (error) {
    console.error("Error in updateFulfillmentStatus:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Get fulfillment statistical metrics
 */
const getFulfillmentStats = async (req, res) => {
  try {
    const { event_id } = req.query;
    const where = event_id ? { event_id } : {};

    const total = await SponsorBenefitFulfillment.count({ where });
    const completed = await SponsorBenefitFulfillment.count({
      where: { ...where, status: { [Op.in]: ["VERIFIED", "COMPLETED"] } },
    });
    const inProgress = await SponsorBenefitFulfillment.count({
      where: { ...where, status: "IN_PROGRESS" },
    });
    const pending = await SponsorBenefitFulfillment.count({
      where: { ...where, status: "PENDING" },
    });

    const todayStr = new Date().toISOString().split("T")[0];
    const overdue = await SponsorBenefitFulfillment.count({
      where: {
        ...where,
        status: { [Op.notIn]: ["VERIFIED", "COMPLETED", "CANCELLED"] },
        deadline_date: { [Op.lt]: todayStr },
      },
    });

    const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;

    return res.status(200).json({
      success: true,
      data: {
        total,
        completed,
        inProgress,
        pending,
        overdue,
        completionRate,
      },
    });
  } catch (error) {
    console.error("Error in getFulfillmentStats:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  listFulfillments,
  createFulfillment,
  updateFulfillmentStatus,
  getFulfillmentStats,
};

