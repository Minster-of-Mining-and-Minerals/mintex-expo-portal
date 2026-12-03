"use strict";

/** Uploaded files are stored as paths (uploads/attachments/...); the app needs a full URL. */
const absoluteFileUrl = (req, value) => {
  if (!value || /^(https?:|data:)/i.test(value)) return value || null;
  const filePath = String(value).replace(/\\/g, "/").replace(/^\/+/, "");
  return `${req.protocol}://${req.get("host")}/${filePath}`;
};

const {
  Event,
  EventDay,
  EventProgram,
  ProgramCategory,
  EventVenue,
  Speaker,
  ExhibitionArea,
  ExhibitionSlot,
  CompanyExhibitionProfile,
  RegistrationEventPass,
  EventCheckIn,
  Registration,
  sequelize,
} = require("../../models");
const { Op } = require("sequelize");

/**
 * Mobile Current Event Overview
 */
const getCurrentEvent = async (req, res) => {
  try {
    const event = await Event.findOne({
      where: { status: "PUBLISHED" },
      order: [["created_at", "DESC"]],
      include: [
        {
          model: EventDay,
          as: "days",
          where: { is_active: true },
          required: false,
        },
      ],
    });

    if (!event) {
      return res.status(404).json({
        error: { code: "not_found", message: "No active published event found" },
      });
    }

    const speakerCount = await Speaker.count({ where: { status: "ACTIVE" } });
    const exhibitorCount = await CompanyExhibitionProfile.count({
      where: { event_id: event.event_id, publication_status: "APPROVED" },
    });
    const programCount = await EventProgram.count({
      where: { event_id: event.event_id, publication_status: "PUBLISHED" },
    });

    return res.status(200).json({
      id: event.event_id,
      title: event.title,
      slug: event.slug,
      edition: event.edition,
      shortDescription: event.short_description,
      description: event.description,
      bannerUrl: event.banner_url,
      logoUrl: event.logo_url,
      venue: event.venue,
      location: event.location,
      startDate: event.start_date,
      endDate: event.end_date,
      startTime: event.start_time,
      endTime: event.end_time,
      timezone: event.timezone,
      status: event.status,
      metrics: {
        speakers: speakerCount,
        exhibitors: exhibitorCount,
        sessions: programCount,
        days: (event.days || []).length,
      },
      days: (event.days || []).map((d) => ({
        id: d.id,
        dayNumber: d.day_number,
        date: d.date,
        title: d.title,
        description: d.description,
      })),
    });
  } catch (error) {
    console.error("Error in mobile getCurrentEvent:", error);
    return res.status(500).json({ error: { code: "server_error", message: error.message } });
  }
};

/**
 * Mobile Sessions List
 */
const getSessions = async (req, res) => {
  try {
    const { day_id, category_id, search } = req.query;

    const event = await Event.findOne({ where: { status: "PUBLISHED" } });
    if (!event) {
      return res.status(200).json([]);
    }

    const where = {
      event_id: event.event_id,
      publication_status: "PUBLISHED",
    };

    if (day_id) where.event_day_id = day_id;
    if (category_id) where.program_category_id = category_id;
    if (search) {
      where[Op.or] = [
        { title: { [Op.iLike]: `%${search}%` } },
        { description: { [Op.iLike]: `%${search}%` } },
      ];
    }

    const programs = await EventProgram.findAll({
      where,
      include: [
        { model: EventDay, as: "day" },
        { model: ProgramCategory, as: "category" },
        { model: EventVenue, as: "venue" },
        { model: Speaker, as: "speakers" },
      ],
      order: [
        [{ model: EventDay, as: "day" }, "day_number", "ASC"],
        ["start_time", "ASC"],
      ],
    });

    const formatted = programs.map((p) => ({
      id: p.id,
      title: p.title,
      description: p.description,
      startTime: p.start_time,
      endTime: p.end_time,
      day: p.day ? { id: p.day.id, dayNumber: p.day.day_number, date: p.day.date } : null,
      category: p.category ? { id: p.category.id, name: p.category.name, colorCode: p.category.color_code } : null,
      venue: p.venue ? { id: p.venue.id, name: p.venue.name, roomNumber: p.venue.room_number } : null,
      speakers: (p.speakers || []).map((s) => ({
        id: s.id,
        name: s.name || s.full_name,
        title: s.job_title || s.title,
        organization: s.organization,
        photoUrl: absoluteFileUrl(req, s.photo_url),
      })),
    }));

    return res.status(200).json(formatted);
  } catch (error) {
    console.error("Error in mobile getSessions:", error);
    return res.status(500).json({ error: { code: "server_error", message: error.message } });
  }
};

/**
 * Mobile Speakers Directory
 */
const getSpeakers = async (req, res) => {
  try {
    const { search } = req.query;

    const where = { status: "ACTIVE" };
    if (search) {
      where[Op.or] = [
        { name: { [Op.iLike]: `%${search}%` } },
        { organization: { [Op.iLike]: `%${search}%` } },
        { job_title: { [Op.iLike]: `%${search}%` } },
      ];
    }

    const speakers = await Speaker.findAll({
      where,
      order: [["display_order", "ASC"], ["name", "ASC"]],
    });

    return res.status(200).json(
      speakers.map((s) => ({
        id: s.id,
        name: s.name,
        slug: s.slug,
        title: s.job_title,
        organization: s.organization,
        category: s.category,
        photoUrl: absoluteFileUrl(req, s.photo_url),
        bio: s.biography,
        expertiseAreas: s.expertise_areas || [],
      }))
    );
  } catch (error) {
    console.error("Error in mobile getSpeakers:", error);
    return res.status(500).json({ error: { code: "server_error", message: error.message } });
  }
};

/**
 * Mobile Exhibitors Directory
 */
const getExhibitors = async (req, res) => {
  try {
    const event = await Event.findOne({ where: { status: "PUBLISHED" } });
    if (!event) return res.status(200).json([]);

    const exhibitors = await CompanyExhibitionProfile.findAll({
      where: {
        event_id: event.event_id,
        publication_status: "APPROVED",
      },
      include: [
        {
          model: Registration,
          as: "registration",
          include: [
            {
              model: sequelize.models.CompanyExhibitionAllocation,
              as: "exhibitionAllocation",
              include: [{ model: ExhibitionSlot, as: "slot", include: [{ model: ExhibitionArea, as: "area" }] }],
            },
          ],
        },
      ],
      order: [["company_name", "ASC"]],
    });

    const data = exhibitors.map((e) => {
      const slot = e.registration?.exhibitionAllocation?.slot;
      return {
        id: e.id,
        companyName: e.company_name,
        slug: e.slug,
        logoUrl: e.logo_url,
        businessCategory: e.business_category,
        description: e.description,
        website: e.website,
        booth: slot
          ? {
              code: slot.slot_code,
              name: slot.slot_name,
              areaName: slot.area?.name,
              floor: slot.area?.floor,
            }
          : null,
      };
    });

    return res.status(200).json(data);
  } catch (error) {
    console.error("Error in mobile getExhibitors:", error);
    return res.status(500).json({ error: { code: "server_error", message: error.message } });
  }
};

module.exports = {
  getCurrentEvent,
  getSessions,
  getSpeakers,
  getExhibitors,
};

