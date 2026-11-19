"use strict";

const {
  Event,
  Registration,
  RegistrationEventPass,
  EventCheckIn,
  ExhibitionSlot,
  CompanyExhibitionAllocation,
  CompanyExhibitionProfile,
  EventProgram,
  ProgramCategory,
  Speaker,
  B2BMeeting,
  sequelize,
} = require("../../models");
const { Op } = require("sequelize");

/**
 * Get unified event analytics across all 5 modules
 */
const getUnifiedEventAnalytics = async (req, res) => {
  try {
    const { event_id } = req.query;

    const eventWhere = event_id ? { event_id } : {};
    const passWhere = event_id ? { event_id } : {};
    const checkInWhere = event_id ? { event_id, check_in_type: "CHECK_IN" } : { check_in_type: "CHECK_IN" };
    const b2bWhere = event_id ? { event_id } : {};

    // 1. Registrations Analytics
    const totalRegistrations = await Registration.count();
    const approvedRegistrations = await Registration.count({ where: { status: "APPROVED" } });
    const underReviewRegistrations = await Registration.count({ where: { status: "UNDER_REVIEW" } });
    const rejectedRegistrations = await Registration.count({ where: { status: "REJECTED" } });

    // 2. Attendance & Check-in Analytics
    const totalPassesIssued = await RegistrationEventPass.count({ where: passWhere });
    const totalCheckInScans = await EventCheckIn.count({ where: checkInWhere });
    const uniqueAttendeesCheckedIn = await EventCheckIn.count({
      where: checkInWhere,
      distinct: true,
      col: "pass_id",
    });

    const categoryAttendance = await RegistrationEventPass.findAll({
      where: passWhere,
      attributes: [
        "participant_category",
        [sequelize.fn("COUNT", sequelize.col("id")), "count"],
      ],
      group: ["participant_category"],
    });

    const entranceTraffic = await EventCheckIn.findAll({
      where: checkInWhere,
      attributes: [
        "entrance_name",
        [sequelize.fn("COUNT", sequelize.col("id")), "count"],
      ],
      group: ["entrance_name"],
    });

    // 3. Exhibition Floor & Space Analytics
    const totalSlots = await ExhibitionSlot.count(event_id ? {
      include: [{ model: sequelize.models.ExhibitionArea, as: "area", where: { event_id } }],
    } : {});

    const allocatedSlots = await ExhibitionSlot.count({
      where: { status: "ALLOCATED" },
      ...(event_id ? {
        include: [{ model: sequelize.models.ExhibitionArea, as: "area", where: { event_id } }],
      } : {}),
    });

    const availableSlots = await ExhibitionSlot.count({
      where: { status: "AVAILABLE" },
      ...(event_id ? {
        include: [{ model: sequelize.models.ExhibitionArea, as: "area", where: { event_id } }],
      } : {}),
    });

    const reservedSlots = await ExhibitionSlot.count({
      where: { status: "RESERVED" },
      ...(event_id ? {
        include: [{ model: sequelize.models.ExhibitionArea, as: "area", where: { event_id } }],
      } : {}),
    });

    const occupancyRate = totalSlots > 0 ? Math.round((allocatedSlots / totalSlots) * 100) : 0;

    // 4. Daily Programs & Sessions Analytics
    const totalPrograms = await EventProgram.count(event_id ? { where: { event_id } } : {});
    const totalSpeakers = await Speaker.count();

    const programsByCategory = await EventProgram.findAll({
      ...(event_id ? { where: { event_id } } : {}),
      include: [{ model: ProgramCategory, as: "category", attributes: ["name", "color_code"] }],
      attributes: [
        "program_category_id",
        [sequelize.fn("COUNT", sequelize.col("EventProgram.id")), "count"],
      ],
      group: ["program_category_id", "category.id", "category.name", "category.color_code"],
    });

    // 5. B2B Matchmaking Analytics
    const totalB2BRequests = await B2BMeeting.count({ where: b2bWhere });
    const confirmedB2BMeetings = await B2BMeeting.count({ where: { ...b2bWhere, status: "ACCEPTED" } });
    const completedB2BMeetings = await B2BMeeting.count({ where: { ...b2bWhere, status: "COMPLETED" } });
    const pendingB2BMeetings = await B2BMeeting.count({ where: { ...b2bWhere, status: "PENDING" } });

    return res.status(200).json({
      success: true,
      data: {
        registrations: {
          total: totalRegistrations,
          approved: approvedRegistrations,
          underReview: underReviewRegistrations,
          rejected: rejectedRegistrations,
          approvalRate: totalRegistrations > 0 ? Math.round((approvedRegistrations / totalRegistrations) * 100) : 0,
        },
        attendance: {
          passesIssued: totalPassesIssued,
          totalScans: totalCheckInScans,
          uniqueCheckedIn: uniqueAttendeesCheckedIn,
          remaining: Math.max(0, (approvedRegistrations || totalPassesIssued) - uniqueAttendeesCheckedIn),
          checkInRate: totalPassesIssued > 0 ? Math.round((uniqueAttendeesCheckedIn / totalPassesIssued) * 100) : 0,
          byCategory: categoryAttendance.map((c) => ({
            category: c.participant_category,
            count: parseInt(c.getDataValue("count"), 10),
          })),
          byEntrance: entranceTraffic.map((e) => ({
            entrance: e.entrance_name,
            count: parseInt(e.getDataValue("count"), 10),
          })),
        },
        exhibition: {
          totalSlots,
          allocatedSlots,
          availableSlots,
          reservedSlots,
          occupancyRate,
        },
        programs: {
          totalPrograms,
          totalSpeakers,
          byCategory: programsByCategory.map((p) => ({
            categoryName: p.category?.name || "General",
            color: p.category?.color_code || "#b88f14",
            count: parseInt(p.getDataValue("count"), 10),
          })),
        },
        b2b: {
          totalRequests: totalB2BRequests,
          confirmed: confirmedB2BMeetings,
          completed: completedB2BMeetings,
          pending: pendingB2BMeetings,
          acceptanceRate: totalB2BRequests > 0 ? Math.round((confirmedB2BMeetings / totalB2BRequests) * 100) : 0,
        },
      },
    });
  } catch (error) {
    console.error("Error in getUnifiedEventAnalytics:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Export comprehensive analytics report as CSV
 */
const exportAnalyticsCsv = async (req, res) => {
  try {
    const { event_id } = req.query;

    const event = event_id ? await Event.findByPk(event_id) : await Event.findOne({ where: { status: "PUBLISHED" } });

    // Fetch metric summaries
    const totalReg = await Registration.count();
    const approvedReg = await Registration.count({ where: { status: "APPROVED" } });
    const passes = await RegistrationEventPass.count(event ? { where: { event_id: event.event_id } } : {});
    const checkIns = await EventCheckIn.count(event ? { where: { event_id: event.event_id, check_in_type: "CHECK_IN" } } : { where: { check_in_type: "CHECK_IN" } });
    const totalSlots = await ExhibitionSlot.count();
    const allocatedSlots = await ExhibitionSlot.count({ where: { status: "ALLOCATED" } });
    const b2bTotal = await B2BMeeting.count(event ? { where: { event_id: event.event_id } } : {});
    const b2bAccepted = await B2BMeeting.count(event ? { where: { event_id: event.event_id, status: "ACCEPTED" } } : { where: { status: "ACCEPTED" } });

    const rows = [
      ["MINTEX EXPO - UNIFIED EVENT ECOSYSTEM ANALYTICS REPORT"],
      ["Generated At", new Date().toISOString()],
      ["Event Edition", event?.title || "All Editions"],
      ["Dates", `${event?.start_date || ""} to ${event?.end_date || ""}`],
      [],
      ["1. REGISTRATION METRICS", "VALUE"],
      ["Total Registrations", totalReg],
      ["Approved Registrations", approvedReg],
      ["Approval Rate (%)", totalReg > 0 ? Math.round((approvedReg / totalReg) * 100) : 0],
      [],
      ["2. ATTENDANCE & GATE METRICS", "VALUE"],
      ["Digital Passes Issued", passes],
      ["Total Gate Scans", checkIns],
      ["Gate Check-in Rate (%)", passes > 0 ? Math.round((checkIns / passes) * 100) : 0],
      [],
      ["3. EXHIBITION SPACE METRICS", "VALUE"],
      ["Total Exhibition Booth Slots", totalSlots],
      ["Allocated Booths", allocatedSlots],
      ["Occupancy Rate (%)", totalSlots > 0 ? Math.round((allocatedSlots / totalSlots) * 100) : 0],
      [],
      ["4. B2B MATCHMAKING METRICS", "VALUE"],
      ["Total B2B Meeting Requests", b2bTotal],
      ["Confirmed B2B Meetings", b2bAccepted],
      ["Meeting Conversion Rate (%)", b2bTotal > 0 ? Math.round((b2bAccepted / b2bTotal) * 100) : 0],
    ];

    const csvContent = rows
      .map((row) =>
        row
          .map((cell) => {
            const str = (cell ?? "").toString();
            return `"${str.replace(/"/g, '""')}"`;
          })
          .join(",")
      )
      .join("\r\n");

    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", 'attachment; filename="mintex-expo-analytics.csv"');
    return res.status(200).send(csvContent);
  } catch (error) {
    console.error("Error in exportAnalyticsCsv:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getUnifiedEventAnalytics,
  exportAnalyticsCsv,
};

