"use strict";

const {
  ExhibitionArea,
  ExhibitionSlot,
  CompanyExhibitionAllocation,
  CompanyExhibitionProfile,
  Registration,
  Event,
  User,
  sequelize,
} = require("../../models");
const { v4: uuidv4 } = require("uuid");
const { Op } = require("sequelize");
const { parsePagination, buildMeta } = require("../../utils/pagination");
const { allocateToRegistration, BoothSelectionError, holdersForSlots } = require("../../services/boothSelectionService");

// ----------------------------------------------------
// EXHIBITION AREAS
// ----------------------------------------------------

const getExhibitionAreas = async (req, res) => {
  try {
    const { event_id } = req.query;
    const where = event_id ? { event_id } : {};

    const areas = await ExhibitionArea.findAll({
      where,
      include: [
        {
          model: ExhibitionSlot,
          as: "slots",
          attributes: ["id", "status"],
        },
      ],
      order: [["display_order", "ASC"], ["name", "ASC"]],
    });

    // Enhance with slot stats
    const enhanced = areas.map((a) => {
      const slots = a.slots || [];
      const totalSlots = slots.length;
      const allocatedSlots = slots.filter((s) => s.status === "ALLOCATED" || s.status === "OCCUPIED").length;
      const availableSlots = slots.filter((s) => s.status === "AVAILABLE").length;
      return {
        ...a.toJSON(),
        stats: {
          totalSlots,
          allocatedSlots,
          availableSlots,
        },
      };
    });

    return res.status(200).json({ success: true, data: enhanced });
  } catch (error) {
    console.error("Error fetching exhibition areas:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

const createExhibitionArea = async (req, res) => {
  try {
    const { event_id, name, code, description, floor, capacity, display_order } = req.body;
    if (!event_id || !name) {
      return res.status(400).json({ success: false, message: "event_id and name are required" });
    }

    const area = await ExhibitionArea.create({
      id: uuidv4(),
      event_id,
      name,
      code: code || name.toUpperCase().replace(/[^A-Z0-9]+/g, "-"),
      description,
      floor,
      capacity: capacity || 0,
      display_order: display_order || 1,
      status: "ACTIVE",
    });

    return res.status(201).json({ success: true, data: area });
  } catch (error) {
    console.error("Error creating exhibition area:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

const updateExhibitionArea = async (req, res) => {
  try {
    const { id } = req.params;
    const area = await ExhibitionArea.findByPk(id);
    if (!area) {
      return res.status(404).json({ success: false, message: "Exhibition area not found" });
    }

    const { name, code, description, floor, capacity, display_order, status } = req.body;
    await area.update({
      name: name !== undefined ? name : area.name,
      code: code !== undefined ? code : area.code,
      description: description !== undefined ? description : area.description,
      floor: floor !== undefined ? floor : area.floor,
      capacity: capacity !== undefined ? capacity : area.capacity,
      display_order: display_order !== undefined ? display_order : area.display_order,
      status: status !== undefined ? status : area.status,
      updated_at: new Date(),
    });

    return res.status(200).json({ success: true, data: area });
  } catch (error) {
    console.error("Error updating exhibition area:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// ----------------------------------------------------
// EXHIBITION SLOTS
// ----------------------------------------------------

const getExhibitionSlots = async (req, res) => {
  try {
    const { event_id, exhibition_area_id, status, search } = req.query;
    const { page, limit, offset } = parsePagination(req.query);

    let whereClause = {};
    if (event_id) whereClause.event_id = event_id;
    if (exhibition_area_id && exhibition_area_id !== "ALL") whereClause.exhibition_area_id = exhibition_area_id;
    if (status && status !== "ALL") whereClause.status = status;

    if (search) {
      whereClause[Op.or] = [
        { slot_code: { [Op.iLike]: `%${search}%` } },
        { slot_name: { [Op.iLike]: `%${search}%` } },
      ];
    }

    const { count, rows: slots } = await ExhibitionSlot.findAndCountAll({
      where: whereClause,
      include: [
        { model: ExhibitionArea, as: "area" },
        {
          model: CompanyExhibitionAllocation,
          as: "allocation",
          where: { allocation_status: { [Op.in]: ["ALLOCATED", "CONFIRMED"] } },
          required: false,
          include: [{ model: Registration, as: "registration", attributes: ["id", "applicant_company", "applicant_name", "applicant_email"] }],
        },
      ],
      order: [
        ["slot_code", "ASC"],
      ],
      limit,
      offset,
      distinct: true,
    });

    // Booths an exhibitor selected on their registration form are RESERVED; show who holds them
    const holders = await holdersForSlots(slots.filter((sl) => sl.status === "RESERVED").map((sl) => sl.id));
    const data = slots.map((sl) => {
      const json = sl.toJSON();
      const holder = holders.get(sl.id);
      json.held_by = holder
        ? {
            registration_id: holder.id,
            reference_number: holder.reference_number,
            company_name: holder.applicant_company || holder.applicant_name,
            status: holder.status,
          }
        : null;
      return json;
    });

    return res.status(200).json({
      success: true,
      message: "Exhibition slots fetched successfully",
      data,
      meta: buildMeta(count, page, limit),
    });
  } catch (error) {
    console.error("Error fetching exhibition slots:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

const createExhibitionSlot = async (req, res) => {
  try {
    const {
      event_id,
      exhibition_area_id,
      slot_code,
      slot_name,
      dimensions = "3m x 3m",
      area_sqm = 9.0,
      slot_type = "Standard Booth",
      price = 0.0,
      currency = "ETB",
      description,
      grid_x = 0,
      grid_y = 0,
      width = 1,
      height = 1,
    } = req.body;

    if (!event_id || !exhibition_area_id || !slot_code) {
      return res.status(400).json({
        success: false,
        message: "event_id, exhibition_area_id, and slot_code are required",
      });
    }

    // Verify slot code uniqueness for event
    const existing = await ExhibitionSlot.findOne({
      where: { event_id, slot_code: slot_code.trim().toUpperCase() },
    });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: `Slot code "${slot_code}" already exists for this event`,
      });
    }

    const slot = await ExhibitionSlot.create({
      id: uuidv4(),
      event_id,
      exhibition_area_id,
      slot_code: slot_code.trim().toUpperCase(),
      slot_name: slot_name || `Booth ${slot_code.trim().toUpperCase()}`,
      dimensions,
      area_sqm,
      slot_type,
      price,
      currency,
      description,
      status: "AVAILABLE",
      grid_x,
      grid_y,
      width,
      height,
    });

    const fullSlot = await ExhibitionSlot.findByPk(slot.id, {
      include: [{ model: ExhibitionArea, as: "area" }],
    });

    return res.status(201).json({ success: true, data: fullSlot });
  } catch (error) {
    console.error("Error creating exhibition slot:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// ----------------------------------------------------
// TRANSACTIONAL SLOT ALLOCATION
// ----------------------------------------------------

const allocateSlot = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { slot_id, registration_id, notes } = req.body;
    const allocated_by = req.user?.user_id;

    if (!slot_id || !registration_id) {
      await t.rollback();
      return res.status(400).json({
        success: false,
        message: "slot_id and registration_id are required",
      });
    }

    // 1. Fetch registration
    const registration = await Registration.findByPk(registration_id, { transaction: t });
    if (!registration) {
      await t.rollback();
      return res.status(404).json({ success: false, message: "Registration not found" });
    }

    // 2. Lock the slot, create the allocation and the exhibitor profile (shared with registration approval)
    let result;
    try {
      result = await allocateToRegistration({
        slotId: slot_id,
        registration,
        allocatedBy: allocated_by || null,
        notes: notes || null,
        transaction: t,
      });
    } catch (err) {
      if (err instanceof BoothSelectionError) {
        await t.rollback();
        return res.status(err.status).json({ success: false, message: err.message });
      }
      throw err;
    }
    const { allocationId, slot, companyName } = result;

    await t.commit();

    const fullAllocation = await CompanyExhibitionAllocation.findByPk(allocationId, {
      include: [
        { model: ExhibitionSlot, as: "slot", include: [{ model: ExhibitionArea, as: "area" }] },
        { model: Registration, as: "registration" },
      ],
    });

    return res.status(201).json({
      success: true,
      message: `Slot ${slot.slot_code} successfully allocated to ${companyName}`,
      data: fullAllocation,
    });
  } catch (error) {
    if (!t.finished) await t.rollback();
    console.error("Error allocating exhibition slot:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// Release an existing slot allocation
const releaseSlot = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { slot_id, release_reason = "Administrative reallocation" } = req.body;

    if (!slot_id) {
      await t.rollback();
      return res.status(400).json({ success: false, message: "slot_id is required" });
    }

    const slot = await ExhibitionSlot.findByPk(slot_id, {
      transaction: t,
      lock: t.LOCK.UPDATE,
    });

    if (!slot) {
      await t.rollback();
      return res.status(404).json({ success: false, message: "Slot not found" });
    }

    const allocation = await CompanyExhibitionAllocation.findOne({
      where: {
        exhibition_slot_id: slot_id,
        allocation_status: { [Op.in]: ["ALLOCATED", "CONFIRMED"] },
      },
      transaction: t,
    });

    if (allocation) {
      await allocation.update(
        {
          allocation_status: "RELEASED",
          release_reason,
          updated_at: new Date(),
        },
        { transaction: t }
      );
    }

    // Set slot status back to AVAILABLE
    await slot.update({ status: "AVAILABLE", updated_at: new Date() }, { transaction: t });

    await t.commit();

    return res.status(200).json({
      success: true,
      message: `Slot ${slot.slot_code} released and is now AVAILABLE`,
      data: { slot_id, status: "AVAILABLE" },
    });
  } catch (error) {
    if (!t.finished) await t.rollback();
    console.error("Error releasing exhibition slot:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// Retrieve eligible registered companies available for slot allocation
const getEligibleCompanies = async (req, res) => {
  try {
    const { event_id } = req.query;

    // Find registrations that are approved and don't currently hold an active allocation for this event
    const activeAllocations = await CompanyExhibitionAllocation.findAll({
      where: {
        ...(event_id ? { event_id } : {}),
        allocation_status: { [Op.in]: ["ALLOCATED", "CONFIRMED"] },
      },
      attributes: ["registration_id"],
    });

    const allocatedRegIds = activeAllocations.map((a) => a.registration_id);

    const eligible = await Registration.findAll({
      where: {
        status: { [Op.in]: ["APPROVED", "SUBMITTED", "UNDER_REVIEW"] },
        id: { [Op.notIn]: allocatedRegIds },
      },
      attributes: ["id", "reference_number", "applicant_company", "applicant_name", "applicant_email", "applicant_phone", "status"],
      order: [["created_at", "DESC"]],
      limit: 100,
    });

    return res.status(200).json({ success: true, data: eligible });
  } catch (error) {
    console.error("Error fetching eligible companies:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getExhibitionAreas,
  createExhibitionArea,
  updateExhibitionArea,
  getExhibitionSlots,
  createExhibitionSlot,
  allocateSlot,
  releaseSlot,
  getEligibleCompanies,
};

