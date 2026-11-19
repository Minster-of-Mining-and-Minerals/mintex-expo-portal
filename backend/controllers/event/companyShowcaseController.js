"use strict";

const {
  CompanyExhibitionProfile,
  CompanyPromotedProduct,
  CompanyEventActivity,
  CompanyExhibitionAllocation,
  ExhibitionSlot,
  ExhibitionArea,
  EventDay,
  EventProgram,
  Event,
  Registration,
  sequelize,
} = require("../../models");
const { v4: uuidv4 } = require("uuid");
const { Op } = require("sequelize");
const { parsePagination, buildMeta } = require("../../utils/pagination");

// Get all company exhibition profiles for an event
const getCompanyProfiles = async (req, res) => {
  try {
    const { event_id, publication_status, search } = req.query;
    const { page, limit, offset } = parsePagination(req.query);

    let whereClause = {};
    if (event_id) whereClause.event_id = event_id;
    if (publication_status && publication_status !== "ALL") whereClause.publication_status = publication_status;

    if (search) {
      whereClause[Op.or] = [
        { company_name: { [Op.iLike]: `%${search}%` } },
        { business_category: { [Op.iLike]: `%${search}%` } },
        { description: { [Op.iLike]: `%${search}%` } },
      ];
    }

    const { count, rows: profiles } = await CompanyExhibitionProfile.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: CompanyPromotedProduct,
          as: "products",
        },
        {
          model: CompanyEventActivity,
          as: "activities",
          include: [{ model: EventDay, as: "day" }],
        },
        {
          model: Registration,
          as: "registration",
          include: [
            {
              model: CompanyExhibitionAllocation,
              as: "exhibitionAllocation",
              where: { allocation_status: { [Op.in]: ["ALLOCATED", "CONFIRMED"] } },
              required: false,
              include: [{ model: ExhibitionSlot, as: "slot", include: [{ model: ExhibitionArea, as: "area" }] }],
            },
          ],
        },
      ],
      order: [
        ["is_featured", "DESC"],
        ["company_name", "ASC"],
      ],
      limit,
      offset,
      distinct: true,
    });

    return res.status(200).json({
      success: true,
      message: "Company profiles fetched successfully",
      data: profiles,
      meta: buildMeta(count, page, limit),
    });
  } catch (error) {
    console.error("Error fetching company profiles:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// Get single company profile by ID
const getCompanyProfileById = async (req, res) => {
  try {
    const { id } = req.params;
    const profile = await CompanyExhibitionProfile.findByPk(id, {
      include: [
        { model: CompanyPromotedProduct, as: "products" },
        {
          model: CompanyEventActivity,
          as: "activities",
          include: [
            { model: EventDay, as: "day" },
            { model: EventProgram, as: "program" },
          ],
        },
        {
          model: Registration,
          as: "registration",
          include: [
            {
              model: CompanyExhibitionAllocation,
              as: "exhibitionAllocation",
              include: [{ model: ExhibitionSlot, as: "slot", include: [{ model: ExhibitionArea, as: "area" }] }],
            },
          ],
        },
      ],
    });

    if (!profile) {
      return res.status(404).json({ success: false, message: "Company profile not found" });
    }

    return res.status(200).json({ success: true, data: profile });
  } catch (error) {
    console.error("Error fetching company profile by id:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// Update company profile
const updateCompanyProfile = async (req, res) => {
  try {
    const { id } = req.params;
    const profile = await CompanyExhibitionProfile.findByPk(id);
    if (!profile) {
      return res.status(404).json({ success: false, message: "Company profile not found" });
    }

    const {
      company_name,
      description,
      logo_url,
      cover_image_url,
      business_category,
      country,
      website,
      email,
      phone,
      social_links,
      publication_status,
      is_featured,
    } = req.body;

    await profile.update({
      company_name: company_name !== undefined ? company_name : profile.company_name,
      description: description !== undefined ? description : profile.description,
      logo_url: logo_url !== undefined ? logo_url : profile.logo_url,
      cover_image_url: cover_image_url !== undefined ? cover_image_url : profile.cover_image_url,
      business_category: business_category !== undefined ? business_category : profile.business_category,
      country: country !== undefined ? country : profile.country,
      website: website !== undefined ? website : profile.website,
      email: email !== undefined ? email : profile.email,
      phone: phone !== undefined ? phone : profile.phone,
      social_links: social_links !== undefined ? social_links : profile.social_links,
      publication_status: publication_status !== undefined ? publication_status : profile.publication_status,
      is_featured: is_featured !== undefined ? is_featured : profile.is_featured,
      updated_at: new Date(),
    });

    return res.status(200).json({
      success: true,
      message: "Company profile updated successfully",
      data: profile,
    });
  } catch (error) {
    console.error("Error updating company profile:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// Add product to company profile
const addProduct = async (req, res) => {
  try {
    const {
      company_profile_id,
      name,
      description,
      category,
      images = [],
      specifications = {},
      promotional_info,
      inquiry_url,
      is_featured = false,
      display_order = 1,
    } = req.body;

    if (!company_profile_id || !name) {
      return res.status(400).json({ success: false, message: "company_profile_id and name are required" });
    }

    const product = await CompanyPromotedProduct.create({
      id: uuidv4(),
      company_profile_id,
      name,
      description,
      category,
      images: Array.isArray(images) ? images : [],
      specifications: typeof specifications === "object" ? specifications : {},
      promotional_info,
      inquiry_url,
      is_featured,
      display_order,
      status: "APPROVED",
      created_at: new Date(),
      updated_at: new Date(),
    });

    return res.status(201).json({ success: true, data: product });
  } catch (error) {
    console.error("Error adding product:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// Add scheduled activity for company
const addActivity = async (req, res) => {
  try {
    const {
      event_id,
      company_profile_id,
      event_day_id,
      program_id,
      title,
      activity_type = "PRODUCT_DEMO",
      description,
      start_time,
      end_time,
      location,
    } = req.body;

    if (!event_id || !company_profile_id || !event_day_id || !title || !start_time || !end_time) {
      return res.status(400).json({
        success: false,
        message: "event_id, company_profile_id, event_day_id, title, start_time, end_time are required",
      });
    }

    const activity = await CompanyEventActivity.create({
      id: uuidv4(),
      event_id,
      company_profile_id,
      event_day_id,
      program_id: program_id || null,
      title,
      activity_type,
      description,
      start_time,
      end_time,
      location: location || "Exhibition Booth",
      status: "SCHEDULED",
      created_at: new Date(),
      updated_at: new Date(),
    });

    return res.status(201).json({ success: true, data: activity });
  } catch (error) {
    console.error("Error adding activity:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getCompanyProfiles,
  getCompanyProfileById,
  updateCompanyProfile,
  addProduct,
  addActivity,
};

