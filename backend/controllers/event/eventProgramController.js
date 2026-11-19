"use strict";

const {
  EventProgram,
  EventDay,
  EventVenue,
  ProgramCategory,
  Speaker,
  ProgramSpeaker,
  Event,
  sequelize,
} = require("../../models");
const { v4: uuidv4 } = require("uuid");
const { Op } = require("sequelize");
const { parsePagination, buildMeta } = require("../../utils/pagination");

// Helper to convert time "HH:mm" to minutes from midnight for easy comparison
const timeToMinutes = (timeStr) => {
  if (!timeStr) return 0;
  const [hours, minutes] = timeStr.split(":").map(Number);
  return (hours || 0) * 60 + (minutes || 0);
};

// Check for scheduling conflicts
const detectConflicts = async ({
  programId,
  eventId,
  eventDayId,
  venueId,
  startTime,
  endTime,
  speakerIds = [],
}) => {
  const conflicts = [];
  const startMins = timeToMinutes(startTime);
  const endMins = timeToMinutes(endTime);

  // Find all programs on the same day for this event
  const existingPrograms = await EventProgram.findAll({
    where: {
      event_id: eventId,
      event_day_id: eventDayId,
      ...(programId ? { id: { [Op.ne]: programId } } : {}),
      publication_status: { [Op.ne]: "CANCELLED" },
    },
    include: [
      { model: EventVenue, as: "venue" },
      { model: Speaker, as: "speakers" },
    ],
  });

  for (const prog of existingPrograms) {
    const progStartMins = timeToMinutes(prog.start_time);
    const progEndMins = timeToMinutes(prog.end_time);

    // Overlap condition: start < otherEnd && end > otherStart
    const isOverlapping = startMins < progEndMins && endMins > progStartMins;

    if (isOverlapping) {
      // 1. Check venue conflict (same venue / hall)
      if (venueId && prog.venue_id && venueId === prog.venue_id) {
        conflicts.push({
          type: "VENUE_OVERLAP",
          message: `Venue conflict: "${prog.venue?.name || 'Selected hall'}" is already booked for "${prog.title}" from ${prog.start_time} to ${prog.end_time}.`,
          conflictingProgram: {
            id: prog.id,
            title: prog.title,
            start_time: prog.start_time,
            end_time: prog.end_time,
          },
        });
      }

      // 2. Check speaker conflicts (speaker booked in another program at the same time)
      if (speakerIds && speakerIds.length > 0 && prog.speakers && prog.speakers.length > 0) {
        const progSpeakerIds = prog.speakers.map((s) => s.id);
        const overlapSpeakers = prog.speakers.filter((s) => speakerIds.includes(s.id));

        for (const spk of overlapSpeakers) {
          conflicts.push({
            type: "SPEAKER_DOUBLE_BOOKED",
            message: `Speaker double-booking: "${spk.name}" is already scheduled in "${prog.title}" from ${prog.start_time} to ${prog.end_time}.`,
            conflictingProgram: {
              id: prog.id,
              title: prog.title,
              start_time: prog.start_time,
              end_time: prog.end_time,
            },
            speaker: {
              id: spk.id,
              name: spk.name,
            },
          });
        }
      }
    }
  }

  return conflicts;
};

// Check conflicts endpoint
const checkConflictsEndpoint = async (req, res) => {
  try {
    const { programId, eventId, eventDayId, venueId, startTime, endTime, speakerIds } = req.body;
    const conflicts = await detectConflicts({
      programId,
      eventId,
      eventDayId,
      venueId,
      startTime,
      endTime,
      speakerIds,
    });
    return res.status(200).json({ success: true, conflicts });
  } catch (error) {
    console.error("Error checking conflicts:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// Create a new event program
const createProgram = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const {
      event_id,
      event_day_id,
      category_id,
      venue_id,
      title,
      short_description,
      detailed_description,
      start_time,
      end_time,
      stage_or_area,
      responsible_organizer,
      banner_url,
      display_order = 1,
      publication_status = "PUBLISHED",
      speaker_ids = [], // Array of speaker UUIDs or { speaker_id, role, topic_title }
      force_override = false,
      conflict_override_notes = "",
    } = req.body;

    if (!event_id || !event_day_id || !title || !start_time || !end_time) {
      await t.rollback();
      return res.status(400).json({
        success: false,
        message: "Missing required fields: event_id, event_day_id, title, start_time, end_time",
      });
    }

    const speakerIdList = speaker_ids.map((s) => (typeof s === "string" ? s : s.speaker_id));

    // Conflict detection
    const conflicts = await detectConflicts({
      eventId: event_id,
      eventDayId: event_day_id,
      venueId: venue_id,
      startTime: start_time,
      endTime: end_time,
      speakerIds: speakerIdList,
    });

    if (conflicts.length > 0 && !force_override) {
      await t.rollback();
      return res.status(409).json({
        success: false,
        message: "Scheduling conflicts detected. Resolve or confirm override.",
        conflicts,
        hasConflicts: true,
      });
    }

    const programId = uuidv4();
    const program = await EventProgram.create(
      {
        id: programId,
        event_id,
        event_day_id,
        category_id: category_id || null,
        venue_id: venue_id || null,
        title,
        short_description,
        detailed_description,
        start_time,
        end_time,
        stage_or_area,
        responsible_organizer,
        banner_url,
        display_order,
        publication_status,
        conflict_override_notes: force_override ? conflict_override_notes : null,
        created_at: new Date(),
        updated_at: new Date(),
      },
      { transaction: t }
    );

    // Assign speakers
    if (speaker_ids && speaker_ids.length > 0) {
      const speakerRecords = speaker_ids.map((item, idx) => {
        const isObj = typeof item === "object";
        return {
          id: uuidv4(),
          program_id: programId,
          speaker_id: isObj ? item.speaker_id : item,
          role: isObj && item.role ? item.role : "Presenter",
          topic_title: isObj && item.topic_title ? item.topic_title : null,
          display_order: idx + 1,
          created_at: new Date(),
          updated_at: new Date(),
        };
      });
      await ProgramSpeaker.bulkCreate(speakerRecords, { transaction: t });
    }

    await t.commit();

    const created = await EventProgram.findByPk(programId, {
      include: [
        { model: ProgramCategory, as: "category" },
        { model: EventVenue, as: "venue" },
        { model: Speaker, as: "speakers" },
        { model: EventDay, as: "day" },
      ],
    });

    return res.status(201).json({
      success: true,
      message: "Program created successfully",
      data: created,
    });
  } catch (error) {
    if (!t.finished) await t.rollback();
    console.error("Error creating program:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// Update an existing event program
const updateProgram = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { id } = req.params;
    const {
      event_day_id,
      category_id,
      venue_id,
      title,
      short_description,
      detailed_description,
      start_time,
      end_time,
      stage_or_area,
      responsible_organizer,
      banner_url,
      display_order,
      publication_status,
      speaker_ids,
      force_override = false,
      conflict_override_notes = "",
    } = req.body;

    const program = await EventProgram.findByPk(id);
    if (!program) {
      await t.rollback();
      return res.status(404).json({ success: false, message: "Program not found" });
    }

    const targetDayId = event_day_id || program.event_day_id;
    const targetVenueId = venue_id !== undefined ? venue_id : program.venue_id;
    const targetStartTime = start_time || program.start_time;
    const targetEndTime = end_time || program.end_time;

    let speakerIdList = [];
    if (speaker_ids) {
      speakerIdList = speaker_ids.map((s) => (typeof s === "string" ? s : s.speaker_id));
    }

    // Check conflicts
    const conflicts = await detectConflicts({
      programId: id,
      eventId: program.event_id,
      eventDayId: targetDayId,
      venueId: targetVenueId,
      startTime: targetStartTime,
      endTime: targetEndTime,
      speakerIds: speakerIdList,
    });

    if (conflicts.length > 0 && !force_override) {
      await t.rollback();
      return res.status(409).json({
        success: false,
        message: "Scheduling conflicts detected. Resolve or confirm override.",
        conflicts,
        hasConflicts: true,
      });
    }

    await program.update(
      {
        event_day_id: targetDayId,
        category_id: category_id !== undefined ? category_id : program.category_id,
        venue_id: targetVenueId,
        title: title !== undefined ? title : program.title,
        short_description: short_description !== undefined ? short_description : program.short_description,
        detailed_description: detailed_description !== undefined ? detailed_description : program.detailed_description,
        start_time: targetStartTime,
        end_time: targetEndTime,
        stage_or_area: stage_or_area !== undefined ? stage_or_area : program.stage_or_area,
        responsible_organizer: responsible_organizer !== undefined ? responsible_organizer : program.responsible_organizer,
        banner_url: banner_url !== undefined ? banner_url : program.banner_url,
        display_order: display_order !== undefined ? display_order : program.display_order,
        publication_status: publication_status !== undefined ? publication_status : program.publication_status,
        conflict_override_notes: force_override ? conflict_override_notes : program.conflict_override_notes,
        updated_at: new Date(),
      },
      { transaction: t }
    );

    // Sync speakers if speaker_ids was provided
    if (speaker_ids !== undefined) {
      await ProgramSpeaker.destroy({ where: { program_id: id }, transaction: t });
      if (speaker_ids.length > 0) {
        const speakerRecords = speaker_ids.map((item, idx) => {
          const isObj = typeof item === "object";
          return {
            id: uuidv4(),
            program_id: id,
            speaker_id: isObj ? item.speaker_id : item,
            role: isObj && item.role ? item.role : "Presenter",
            topic_title: isObj && item.topic_title ? item.topic_title : null,
            display_order: idx + 1,
            created_at: new Date(),
            updated_at: new Date(),
          };
        });
        await ProgramSpeaker.bulkCreate(speakerRecords, { transaction: t });
      }
    }

    await t.commit();

    const updated = await EventProgram.findByPk(id, {
      include: [
        { model: ProgramCategory, as: "category" },
        { model: EventVenue, as: "venue" },
        { model: Speaker, as: "speakers" },
        { model: EventDay, as: "day" },
      ],
    });

    return res.status(200).json({
      success: true,
      message: "Program updated successfully",
      data: updated,
    });
  } catch (error) {
    if (!t.finished) await t.rollback();
    console.error("Error updating program:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// Get programs with filters
const getPrograms = async (req, res) => {
  try {
    const { event_id, event_day_id, category_id, venue_id, search } = req.query;
    const { page, limit, offset } = parsePagination(req.query);

    let whereClause = {};
    if (event_id) whereClause.event_id = event_id;
    if (event_day_id && event_day_id !== "ALL") whereClause.event_day_id = event_day_id;
    if (category_id && category_id !== "ALL") whereClause.category_id = category_id;
    if (venue_id && venue_id !== "ALL") whereClause.venue_id = venue_id;

    if (search) {
      whereClause[Op.or] = [
        { title: { [Op.iLike]: `%${search}%` } },
        { short_description: { [Op.iLike]: `%${search}%` } },
      ];
    }

    const { count, rows: programs } = await EventProgram.findAndCountAll({
      where: whereClause,
      include: [
        { model: ProgramCategory, as: "category" },
        { model: EventVenue, as: "venue" },
        { model: Speaker, as: "speakers" },
        { model: EventDay, as: "day" },
      ],
      order: [
        ["start_time", "ASC"],
        ["display_order", "ASC"],
      ],
      limit,
      offset,
      distinct: true,
    });

    return res.status(200).json({
      success: true,
      message: "Programs fetched successfully",
      data: programs,
      meta: buildMeta(count, page, limit),
    });
  } catch (error) {
    console.error("Error fetching programs:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// Delete program
const deleteProgram = async (req, res) => {
  try {
    const { id } = req.params;
    const program = await EventProgram.findByPk(id);
    if (!program) {
      return res.status(404).json({ success: false, message: "Program not found" });
    }

    await program.destroy();
    return res.status(200).json({ success: true, message: "Program deleted successfully" });
  } catch (error) {
    console.error("Error deleting program:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// Program Categories CRUD
const getCategories = async (req, res) => {
  try {
    const categories = await ProgramCategory.findAll({
      order: [["display_order", "ASC"], ["name", "ASC"]],
    });
    return res.status(200).json({ success: true, data: categories });
  } catch (error) {
    console.error("Error fetching categories:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

const createCategory = async (req, res) => {
  try {
    const { name, description, icon, color_code, display_order } = req.body;
    if (!name) {
      return res.status(400).json({ success: false, message: "Name is required" });
    }
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const category = await ProgramCategory.create({
      id: uuidv4(),
      name,
      slug,
      description,
      icon: icon || "Calendar",
      color_code: color_code || "#B88F14",
      display_order: display_order || 1,
      is_active: true,
    });
    return res.status(201).json({ success: true, data: category });
  } catch (error) {
    console.error("Error creating category:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// Event Venues CRUD
const getVenues = async (req, res) => {
  try {
    const { event_id } = req.query;
    const where = event_id ? { event_id } : {};
    const venues = await EventVenue.findAll({
      where,
      order: [["name", "ASC"]],
    });
    return res.status(200).json({ success: true, data: venues });
  } catch (error) {
    console.error("Error fetching venues:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

const createVenue = async (req, res) => {
  try {
    const { event_id, name, code, floor, capacity, description } = req.body;
    if (!event_id || !name) {
      return res.status(400).json({ success: false, message: "event_id and name are required" });
    }
    const venue = await EventVenue.create({
      id: uuidv4(),
      event_id,
      name,
      code,
      floor,
      capacity: capacity || 0,
      description,
      is_active: true,
    });
    return res.status(201).json({ success: true, data: venue });
  } catch (error) {
    console.error("Error creating venue:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  createProgram,
  updateProgram,
  getPrograms,
  deleteProgram,
  checkConflictsEndpoint,
  getCategories,
  createCategory,
  getVenues,
  createVenue,
};

