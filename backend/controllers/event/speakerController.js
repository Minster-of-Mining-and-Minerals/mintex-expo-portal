"use strict";

const { Speaker, EventProgram, EventDay, EventVenue, ProgramSpeaker, sequelize } = require("../../models");
const { v4: uuidv4 } = require("uuid");
const { Op } = require("sequelize");
const { parsePagination, buildMeta } = require("../../utils/pagination");

// Helper to generate slug
const slugify = (text) => {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^\w\-]+/g, "")
    .replace(/\-\-+/g, "-");
};

// Create a new speaker
const createSpeaker = async (req, res) => {
  try {
    const {
      name,
      photo_url,
      job_title,
      organization,
      biography,
      country = "Ethiopia",
      email,
      linkedin_url,
      twitter_url,
      website_url,
      expertise_areas = [],
      category = "Keynote Speaker",
      is_featured = false,
      display_order = 1,
      status = "ACTIVE",
    } = req.body;

    if (!name) {
      return res.status(400).json({ success: false, message: "Speaker name is required" });
    }

    const speakerSlug = slugify(name);

    const speaker = await Speaker.create({
      id: uuidv4(),
      name,
      slug: speakerSlug,
      photo_url,
      job_title,
      organization,
      biography,
      country,
      email,
      linkedin_url,
      twitter_url,
      website_url,
      expertise_areas: Array.isArray(expertise_areas) ? expertise_areas : [],
      category,
      is_featured,
      display_order,
      status,
      created_at: new Date(),
      updated_at: new Date(),
    });

    return res.status(201).json({
      success: true,
      message: "Speaker created successfully",
      data: speaker,
    });
  } catch (error) {
    console.error("Error creating speaker:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// Update an existing speaker
const updateSpeaker = async (req, res) => {
  try {
    const { id } = req.params;
    const speaker = await Speaker.findByPk(id);

    if (!speaker) {
      return res.status(404).json({ success: false, message: "Speaker not found" });
    }

    const {
      name,
      photo_url,
      job_title,
      organization,
      biography,
      country,
      email,
      linkedin_url,
      twitter_url,
      website_url,
      expertise_areas,
      category,
      is_featured,
      display_order,
      status,
    } = req.body;

    await speaker.update({
      name: name !== undefined ? name : speaker.name,
      slug: name ? slugify(name) : speaker.slug,
      photo_url: photo_url !== undefined ? photo_url : speaker.photo_url,
      job_title: job_title !== undefined ? job_title : speaker.job_title,
      organization: organization !== undefined ? organization : speaker.organization,
      biography: biography !== undefined ? biography : speaker.biography,
      country: country !== undefined ? country : speaker.country,
      email: email !== undefined ? email : speaker.email,
      linkedin_url: linkedin_url !== undefined ? linkedin_url : speaker.linkedin_url,
      twitter_url: twitter_url !== undefined ? twitter_url : speaker.twitter_url,
      website_url: website_url !== undefined ? website_url : speaker.website_url,
      expertise_areas: expertise_areas !== undefined ? (Array.isArray(expertise_areas) ? expertise_areas : []) : speaker.expertise_areas,
      category: category !== undefined ? category : speaker.category,
      is_featured: is_featured !== undefined ? is_featured : speaker.is_featured,
      display_order: display_order !== undefined ? display_order : speaker.display_order,
      status: status !== undefined ? status : speaker.status,
      updated_at: new Date(),
    });

    return res.status(200).json({
      success: true,
      message: "Speaker updated successfully",
      data: speaker,
    });
  } catch (error) {
    console.error("Error updating speaker:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// Get speakers with filters and assigned programs
const getSpeakers = async (req, res) => {
  try {
    const { category, status, search, event_id } = req.query;
    const { page, limit, offset } = parsePagination(req.query);

    let whereClause = {};
    if (category && category !== "ALL") whereClause.category = category;
    if (status && status !== "ALL") whereClause.status = status;

    if (search) {
      whereClause[Op.or] = [
        { name: { [Op.iLike]: `%${search}%` } },
        { organization: { [Op.iLike]: `%${search}%` } },
        { job_title: { [Op.iLike]: `%${search}%` } },
      ];
    }

    const { count, rows: speakers } = await Speaker.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: EventProgram,
          as: "programs",
          include: [
            { model: EventDay, as: "day" },
            { model: EventVenue, as: "venue" },
          ],
        },
      ],
      order: [
        ["is_featured", "DESC"],
        ["display_order", "ASC"],
        ["name", "ASC"],
      ],
      limit,
      offset,
      distinct: true,
    });

    return res.status(200).json({
      success: true,
      message: "Speakers fetched successfully",
      data: speakers,
      meta: buildMeta(count, page, limit),
    });
  } catch (error) {
    console.error("Error fetching speakers:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// Get single speaker by ID
const getSpeakerById = async (req, res) => {
  try {
    const { id } = req.params;
    const speaker = await Speaker.findByPk(id, {
      include: [
        {
          model: EventProgram,
          as: "programs",
          include: [
            { model: EventDay, as: "day" },
            { model: EventVenue, as: "venue" },
          ],
        },
      ],
    });

    if (!speaker) {
      return res.status(404).json({ success: false, message: "Speaker not found" });
    }

    return res.status(200).json({
      success: true,
      data: speaker,
    });
  } catch (error) {
    console.error("Error fetching speaker:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// Delete speaker
const deleteSpeaker = async (req, res) => {
  try {
    const { id } = req.params;
    const speaker = await Speaker.findByPk(id);
    if (!speaker) {
      return res.status(404).json({ success: false, message: "Speaker not found" });
    }
    await speaker.destroy();
    return res.status(200).json({ success: true, message: "Speaker deleted successfully" });
  } catch (error) {
    console.error("Error deleting speaker:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  createSpeaker,
  updateSpeaker,
  getSpeakers,
  getSpeakerById,
  deleteSpeaker,
};

