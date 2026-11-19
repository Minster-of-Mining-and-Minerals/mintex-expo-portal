"use strict";

const { UserSavedAgenda, EventProgram, EventDay, EventVenue, Speaker, Event, B2BMeeting, sequelize } = require("../../models");
const { v4: uuidv4 } = require("uuid");
const { Op } = require("sequelize");

/**
 * Sync personal agenda from client or authenticated session
 */
const syncPersonalAgenda = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { event_id, client_token, items = [] } = req.body;
    const userId = req.user?.user_id || null;

    if (!event_id) {
      await t.rollback();
      return res.status(400).json({ success: false, message: "event_id is required" });
    }

    if (!userId && !client_token) {
      await t.rollback();
      return res.status(400).json({ success: false, message: "user_id or client_token is required" });
    }

    // Save or update items
    for (const item of items) {
      const { item_type, item_id, notes, has_reminder = true, reminder_minutes_before = 60 } = item;

      const whereClause = {
        event_id,
        item_type,
        item_id,
      };

      if (userId) {
        whereClause.user_id = userId;
      } else {
        whereClause.client_token = client_token;
      }

      const existing = await UserSavedAgenda.findOne({ where: whereClause, transaction: t });

      if (existing) {
        await existing.update(
          {
            notes: notes !== undefined ? notes : existing.notes,
            has_reminder,
            reminder_minutes_before,
            updated_at: new Date(),
          },
          { transaction: t }
        );
      } else {
        await UserSavedAgenda.create(
          {
            id: uuidv4(),
            event_id,
            user_id: userId,
            client_token: !userId ? client_token : null,
            item_type,
            item_id,
            notes,
            has_reminder,
            reminder_minutes_before,
          },
          { transaction: t }
        );
      }
    }

    await t.commit();

    return res.status(200).json({
      success: true,
      message: "Personal agenda synchronized successfully",
    });
  } catch (error) {
    if (!t.finished) await t.rollback();
    console.error("Error in syncPersonalAgenda:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Remove an item from personal agenda
 */
const removeAgendaItem = async (req, res) => {
  try {
    const { event_id, item_type, item_id, client_token } = req.body;
    const userId = req.user?.user_id || null;

    const where = {
      event_id,
      item_type,
      item_id,
    };

    if (userId) {
      where.user_id = userId;
    } else if (client_token) {
      where.client_token = client_token;
    } else {
      return res.status(400).json({ success: false, message: "Identification required" });
    }

    await UserSavedAgenda.destroy({ where });

    return res.status(200).json({
      success: true,
      message: "Item removed from personal agenda",
    });
  } catch (error) {
    console.error("Error in removeAgendaItem:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Get personal agenda with conflict analysis
 */
const getPersonalAgenda = async (req, res) => {
  try {
    const { event_id, client_token } = req.query;
    const userId = req.user?.user_id || null;

    if (!event_id) {
      return res.status(400).json({ success: false, message: "event_id is required" });
    }

    const where = { event_id };
    if (userId) {
      where[Op.or] = [{ user_id: userId }, { client_token: client_token || null }];
    } else if (client_token) {
      where.client_token = client_token;
    }

    const savedItems = await UserSavedAgenda.findAll({
      where,
      order: [["created_at", "ASC"]],
    });

    const programIds = savedItems.filter((i) => i.item_type === "PROGRAM").map((i) => i.item_id);

    let programs = [];
    if (programIds.length > 0) {
      programs = await EventProgram.findAll({
        where: { id: { [Op.in]: programIds } },
        include: [
          { model: EventDay, as: "day" },
          { model: EventVenue, as: "venue" },
          { model: Speaker, as: "speakers" },
        ],
        order: [
          [{ model: EventDay, as: "day" }, "date", "ASC"],
          ["start_time", "ASC"],
        ],
      });
    }

    // Detect conflicts between saved programs
    const conflicts = [];
    for (let i = 0; i < programs.length; i++) {
      for (let j = i + 1; j < programs.length; j++) {
        const p1 = programs[i];
        const p2 = programs[j];

        if (p1.event_day_id === p2.event_day_id) {
          // Check time overlap
          const p1Start = p1.start_time;
          const p1End = p1.end_time;
          const p2Start = p2.start_time;
          const p2End = p2.end_time;

          if (p1Start < p2End && p1End > p2Start) {
            conflicts.push({
              sessionA: { id: p1.id, title: p1.title, time: `${p1Start} - ${p1End}` },
              sessionB: { id: p2.id, title: p2.title, time: `${p2Start} - ${p2End}` },
              message: `Time overlap on Day ${p1.day?.day_number || ""}: "${p1.title}" overlaps with "${p2.title}"`,
            });
          }
        }
      }
    }

    return res.status(200).json({
      success: true,
      data: {
        savedItems,
        programs,
        conflicts,
        hasConflicts: conflicts.length > 0,
      },
    });
  } catch (error) {
    console.error("Error in getPersonalAgenda:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Export selected agenda sessions to .ics iCalendar format
 */
const exportToIcs = async (req, res) => {
  try {
    const { event_id, client_token, program_ids } = req.query;

    let targetIds = [];
    if (program_ids) {
      targetIds = program_ids.split(",").map((s) => s.trim());
    } else {
      const where = { event_id, item_type: "PROGRAM" };
      if (req.user?.user_id) {
        where[Op.or] = [{ user_id: req.user.user_id }, { client_token: client_token || null }];
      } else if (client_token) {
        where.client_token = client_token;
      }

      const items = await UserSavedAgenda.findAll({ where, attributes: ["item_id"] });
      targetIds = items.map((i) => i.item_id);
    }

    if (targetIds.length === 0) {
      return res.status(400).json({ success: false, message: "No programs selected to export" });
    }

    const event = await Event.findByPk(event_id);
    const programs = await EventProgram.findAll({
      where: { id: { [Op.in]: targetIds } },
      include: [
        { model: EventDay, as: "day" },
        { model: EventVenue, as: "venue" },
      ],
      order: [["start_time", "ASC"]],
    });

    // Generate RFC 5545 .ics text
    let icsContent = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Mintex Expo//Event Management System//EN",
      "CALSCALE:GREGORIAN",
      "METHOD:PUBLISH",
      `X-WR-CALNAME:${(event?.title || "Mintex Expo").replace(/[^\w\s]/gi, "")}`,
      "X-WR-TIMEZONE:Africa/Addis_Ababa",
    ];

    for (const prog of programs) {
      const dateStr = prog.day?.date || event?.start_date || new Date().toISOString().split("T")[0];
      const cleanDate = dateStr.replace(/-/g, "");
      const cleanStart = (prog.start_time || "09:00").replace(/:/g, "") + "00";
      const cleanEnd = (prog.end_time || "10:00").replace(/:/g, "") + "00";

      const dtStart = `${cleanDate}T${cleanStart}`;
      const dtEnd = `${cleanDate}T${cleanEnd}`;
      const uid = `mintex-${prog.id}@mintexexpo.gov.et`;
      const summary = (prog.title || "Expo Session").replace(/\n/g, " ");
      const description = (prog.description || "").replace(/\n/g, "\\n");
      const location = (prog.venue?.name || prog.location_details || event?.venue || "Exhibition Centre").replace(/\n/g, " ");

      icsContent.push("BEGIN:VEVENT");
      icsContent.push(`UID:${uid}`);
      icsContent.push(`DTSTAMP:${cleanDate}T000000Z`);
      icsContent.push(`DTSTART;TZID=Africa/Addis_Ababa:${dtStart}`);
      icsContent.push(`DTEND;TZID=Africa/Addis_Ababa:${dtEnd}`);
      icsContent.push(`SUMMARY:${summary}`);
      icsContent.push(`DESCRIPTION:${description}`);
      icsContent.push(`LOCATION:${location}`);
      icsContent.push("STATUS:CONFIRMED");
      icsContent.push("END:VEVENT");
    }

    icsContent.push("END:VCALENDAR");

    const fileContent = icsContent.join("\r\n");

    res.setHeader("Content-Type", "text/calendar; charset=utf-8");
    res.setHeader("Content-Disposition", 'attachment; filename="mintex-expo-agenda.ics"');
    return res.status(200).send(fileContent);
  } catch (error) {
    console.error("Error in exportToIcs:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  syncPersonalAgenda,
  removeAgendaItem,
  getPersonalAgenda,
  exportToIcs,
};

