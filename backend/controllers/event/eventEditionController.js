"use strict";

const { Event, EventDay, EventVenue, EventProgram, ExhibitionSlot, CompanyExhibitionAllocation, User, sequelize } = require("../../models");
const { v4: uuidv4 } = require("uuid");
const { Op } = require("sequelize");
const { parsePagination, buildMeta, buildSearchCondition, mergeWhere } = require("../../utils/pagination");

// Helper to generate slug from title
const slugify = (text) => {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^\w\-]+/g, "")
    .replace(/\-\-+/g, "-");
};

// Helper to calculate days between two dates and generate EventDay objects
const generateDaysForEvent = (eventId, startDateStr, endDateStr) => {
  const days = [];
  const start = new Date(startDateStr);
  const end = new Date(endDateStr);

  if (isNaN(start.getTime()) || isNaN(end.getTime())) {
    return days;
  }

  // Iterate day by day from start to end
  const current = new Date(start);
  let dayNum = 1;

  while (current <= end) {
    const dateStr = current.toISOString().split("T")[0];
    const dateFormatted = current.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });

    days.push({
      id: uuidv4(),
      event_id: eventId,
      day_number: dayNum,
      date: dateStr,
      title: `Day ${dayNum} – ${dateFormatted}`,
      description: `Daily programs and exhibitions for Day ${dayNum}`,
      theme: "",
      is_active: true,
      created_at: new Date(),
      updated_at: new Date(),
    });

    current.setDate(current.getDate() + 1);
    dayNum++;
  }

  return days;
};

// Create a new event edition and automatically generate its event days
const createEventEdition = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const {
      title,
      slug,
      edition,
      short_description,
      description,
      banner_url,
      logo_url,
      venue,
      location,
      address,
      contact_email,
      contact_phone,
      organizer,
      website,
      start_date,
      end_date,
      start_time = "09:00",
      end_time = "18:00",
      timezone = "Africa/Addis_Ababa",
      status = "PUBLISHED",
      is_company_registration_open = true,
      is_sponsorship_open = true,
      is_visitor_registration_open = true,
    } = req.body;

    const created_by = req.user?.user_id;
    if (!created_by) {
      await t.rollback();
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }

    if (!title) {
      await t.rollback();
      return res.status(400).json({ success: false, message: "Title is required" });
    }

    const eventSlug = slug ? slugify(slug) : slugify(title);

    // Verify slug uniqueness
    const existing = await Event.findOne({ where: { slug: eventSlug } });
    if (existing) {
      await t.rollback();
      return res.status(409).json({ success: false, message: "An event with this slug already exists" });
    }

    const eventId = uuidv4();

    const event = await Event.create(
      {
        event_id: eventId,
        title,
        slug: eventSlug,
        edition: edition || new Date().getFullYear().toString(),
        short_description,
        description,
        banner_url,
        logo_url,
        venue,
        location,
        address,
        contact_email,
        contact_phone,
        organizer: organizer || "Ministry of Mines",
        website,
        start_date: start_date || null,
        end_date: end_date || null,
        start_time,
        end_time,
        timezone,
        status,
        is_company_registration_open,
        is_sponsorship_open,
        is_visitor_registration_open,
        is_active: status === "PUBLISHED",
        created_by,
        created_at: new Date(),
        updated_at: new Date(),
      },
      { transaction: t }
    );

    // Automatically generate EventDays if start_date and end_date are provided
    if (start_date && end_date) {
      const dayRecords = generateDaysForEvent(eventId, start_date, end_date);
      if (dayRecords.length > 0) {
        await EventDay.bulkCreate(dayRecords, { transaction: t });
      }
    }

    await t.commit();

    const createdEvent = await Event.findByPk(eventId, {
      include: [{ model: EventDay, as: "days" }],
    });

    return res.status(201).json({
      success: true,
      message: "Event edition created successfully",
      data: createdEvent,
    });
  } catch (error) {
    if (!t.finished) await t.rollback();
    console.error("Error creating event edition:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// Update an existing event edition
const updateEventEdition = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { id } = req.params;
    const {
      title,
      slug,
      edition,
      short_description,
      description,
      banner_url,
      logo_url,
      venue,
      location,
      address,
      contact_email,
      contact_phone,
      organizer,
      website,
      start_date,
      end_date,
      start_time,
      end_time,
      timezone,
      status,
      is_company_registration_open,
      is_sponsorship_open,
      is_visitor_registration_open,
      regenerate_days = false,
    } = req.body;

    const event = await Event.findByPk(id);
    if (!event) {
      await t.rollback();
      return res.status(404).json({ success: false, message: "Event not found" });
    }

    let eventSlug = event.slug;
    if (slug && slug !== event.slug) {
      eventSlug = slugify(slug);
      const existing = await Event.findOne({ where: { slug: eventSlug, event_id: { [Op.ne]: id } } });
      if (existing) {
        await t.rollback();
        return res.status(409).json({ success: false, message: "Slug is already in use by another event" });
      }
    }

    const datesChanged =
      (start_date && start_date !== event.start_date) ||
      (end_date && end_date !== event.end_date);

    await event.update(
      {
        title: title !== undefined ? title : event.title,
        slug: eventSlug,
        edition: edition !== undefined ? edition : event.edition,
        short_description: short_description !== undefined ? short_description : event.short_description,
        description: description !== undefined ? description : event.description,
        banner_url: banner_url !== undefined ? banner_url : event.banner_url,
        logo_url: logo_url !== undefined ? logo_url : event.logo_url,
        venue: venue !== undefined ? venue : event.venue,
        location: location !== undefined ? location : event.location,
        address: address !== undefined ? address : event.address,
        contact_email: contact_email !== undefined ? contact_email : event.contact_email,
        contact_phone: contact_phone !== undefined ? contact_phone : event.contact_phone,
        organizer: organizer !== undefined ? organizer : event.organizer,
        website: website !== undefined ? website : event.website,
        start_date: start_date !== undefined ? start_date : event.start_date,
        end_date: end_date !== undefined ? end_date : event.end_date,
        start_time: start_time !== undefined ? start_time : event.start_time,
        end_time: end_time !== undefined ? end_time : event.end_time,
        timezone: timezone !== undefined ? timezone : event.timezone,
        status: status !== undefined ? status : event.status,
        is_company_registration_open: is_company_registration_open !== undefined ? is_company_registration_open : event.is_company_registration_open,
        is_sponsorship_open: is_sponsorship_open !== undefined ? is_sponsorship_open : event.is_sponsorship_open,
        is_visitor_registration_open: is_visitor_registration_open !== undefined ? is_visitor_registration_open : event.is_visitor_registration_open,
        is_active: status ? status === "PUBLISHED" : event.is_active,
        updated_at: new Date(),
      },
      { transaction: t }
    );

    // If dates changed or requested, sync EventDays
    if ((datesChanged || regenerate_days) && event.start_date && event.end_date) {
      const existingDaysCount = await EventDay.count({ where: { event_id: id } });
      if (existingDaysCount === 0 || regenerate_days) {
        await EventDay.destroy({ where: { event_id: id }, transaction: t });
        const newDays = generateDaysForEvent(id, event.start_date, event.end_date);
        if (newDays.length > 0) {
          await EventDay.bulkCreate(newDays, { transaction: t });
        }
      }
    }

    await t.commit();

    const updated = await Event.findByPk(id, {
      include: [
        { model: EventDay, as: "days" },
        { model: User, as: "creator", attributes: ["user_id", "full_name", "email"] },
      ],
    });

    return res.status(200).json({
      success: true,
      message: "Event updated successfully",
      data: updated,
    });
  } catch (error) {
    if (!t.finished) await t.rollback();
    console.error("Error updating event:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// Get all events with filters and stats
const getEventEditions = async (req, res) => {
  try {
    const { status, search } = req.query;
    const { page, limit, offset } = parsePagination(req.query);

    let whereClause = {};
    if (status && status !== "ALL") {
      whereClause.status = status;
    }

    const searchCond = buildSearchCondition(search, ["title", "description", "venue", "location"], Op);
    whereClause = mergeWhere(whereClause, searchCond);

    const { count, rows: events } = await Event.findAndCountAll({
      where: whereClause,
      include: [
        { model: EventDay, as: "days", attributes: ["id", "day_number", "date", "title"] },
        { model: User, as: "creator", attributes: ["user_id", "full_name", "email"] },
      ],
      order: [["created_at", "DESC"]],
      limit,
      offset,
      distinct: true,
    });

    return res.status(200).json({
      success: true,
      message: "Events fetched successfully",
      data: events,
      meta: buildMeta(count, page, limit),
    });
  } catch (error) {
    console.error("Error fetching events:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// Get single event by ID with all related entities
const getEventEditionById = async (req, res) => {
  try {
    const { id } = req.params;
    const event = await Event.findByPk(id, {
      include: [
        { model: EventDay, as: "days", order: [["day_number", "ASC"]] },
        { model: EventVenue, as: "venues" },
        { model: User, as: "creator", attributes: ["user_id", "full_name", "email"] },
      ],
    });

    if (!event) {
      return res.status(404).json({ success: false, message: "Event not found" });
    }

    // Compute stats
    const programsCount = await EventProgram.count({ where: { event_id: id } });
    const slotsCount = await ExhibitionSlot.count({ where: { event_id: id } });
    const allocatedSlotsCount = await ExhibitionSlot.count({ where: { event_id: id, status: "ALLOCATED" } });

    const data = {
      ...event.toJSON(),
      stats: {
        programsCount,
        slotsCount,
        allocatedSlotsCount,
        availableSlotsCount: Math.max(0, slotsCount - allocatedSlotsCount),
      },
    };

    return res.status(200).json({
      success: true,
      message: "Event fetched successfully",
      data,
    });
  } catch (error) {
    console.error("Error fetching event by id:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// Update event day (title, theme, description)
const updateEventDay = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, theme, is_active } = req.body;

    const day = await EventDay.findByPk(id);
    if (!day) {
      return res.status(404).json({ success: false, message: "Event day not found" });
    }

    await day.update({
      title: title !== undefined ? title : day.title,
      description: description !== undefined ? description : day.description,
      theme: theme !== undefined ? theme : day.theme,
      is_active: is_active !== undefined ? is_active : day.is_active,
      updated_at: new Date(),
    });

    return res.status(200).json({
      success: true,
      message: "Event day updated successfully",
      data: day,
    });
  } catch (error) {
    console.error("Error updating event day:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// Toggle event publication status
const toggleEventStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const validStatuses = ["DRAFT", "PUBLISHED", "UNPUBLISHED", "COMPLETED", "CANCELLED", "ARCHIVED"];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: "Invalid status" });
    }

    const event = await Event.findByPk(id);
    if (!event) {
      return res.status(404).json({ success: false, message: "Event not found" });
    }

    await event.update({
      status,
      is_active: status === "PUBLISHED",
      updated_at: new Date(),
    });

    return res.status(200).json({
      success: true,
      message: `Event status updated to ${status}`,
      data: event,
    });
  } catch (error) {
    console.error("Error updating event status:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  createEventEdition,
  updateEventEdition,
  getEventEditions,
  getEventEditionById,
  updateEventDay,
  toggleEventStatus,
};

