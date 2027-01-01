"use strict";

const {
  Event,
  EventDay,
  EventProgram,
  Speaker,
  ExhibitionArea,
  ExhibitionSlot,
  CompanyExhibitionAllocation,
  RegistrationEventPass,
  EventCheckIn,
  B2BMeeting,
  Registration,
  EventNotification,
  sequelize,
} = require("../../models");
const { Op } = require("sequelize");

/**
 * Unified Live Operational Command Center Overview
 * GET /api/event-management/operations/overview
 */
const getOperationsOverview = async (req, res) => {
  try {
    const { event_id } = req.query;

    let event = null;
    if (event_id) {
      event = await Event.findByPk(event_id, {
        include: [{ model: EventDay, as: "days", where: { is_active: true }, required: false }],
      });
    } else {
      event = await Event.findOne({
        where: { status: { [Op.in]: ["LIVE_NOW", "PUBLISHED", "UPCOMING"] } },
        order: [["created_at", "DESC"]],
        include: [{ model: EventDay, as: "days", where: { is_active: true }, required: false }],
      });
    }

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "No active event edition found for operations command center",
      });
    }

    const eventId = event.event_id;

    // 1. Attendance & Gate Operations
    const totalApprovedRegistrations = await Registration.count({
      where: { status: "APPROVED" },
    });

    const totalPasses = await RegistrationEventPass.count({
      where: { event_id: eventId, status: "ACTIVE" },
    });

    const totalCheckInScans = await EventCheckIn.count({
      where: { event_id: eventId, check_in_type: "CHECK_IN" },
    });

    const totalCheckOutScans = await EventCheckIn.count({
      where: { event_id: eventId, check_in_type: "CHECK_OUT" },
    });

    const distinctCheckedIn = await EventCheckIn.count({
      where: { event_id: eventId, check_in_type: "CHECK_IN" },
      distinct: true,
      col: "pass_id",
    });

    const entranceBreakdown = await EventCheckIn.findAll({
      where: { event_id: eventId, check_in_type: "CHECK_IN" },
      attributes: ["entrance_name", [sequelize.fn("COUNT", sequelize.col("id")), "count"]],
      group: ["entrance_name"],
    });

    const recentScans = await EventCheckIn.findAll({
      where: { event_id: eventId },
      include: [
        {
          model: RegistrationEventPass,
          as: "pass",
          include: [{ model: Registration, as: "registration", attributes: ["applicant_name", "applicant_company"] }],
        },
      ],
      order: [["check_in_time", "DESC"]],
      limit: 15,
    });

    // 2. Exhibition Operations
    const totalSlots = await ExhibitionSlot.count();
    const allocatedSlots = await ExhibitionSlot.count({ where: { status: "ALLOCATED" } });
    const reservedSlots = await ExhibitionSlot.count({ where: { status: "RESERVED" } });
    const availableSlots = await ExhibitionSlot.count({ where: { status: "AVAILABLE" } });
    const occupancyRate = totalSlots > 0 ? Math.round((allocatedSlots / totalSlots) * 100) : 0;

    const recentAllocations = await CompanyExhibitionAllocation.findAll({
      include: [
        { model: ExhibitionSlot, as: "slot" },
        { model: Registration, as: "registration", attributes: ["id", "applicant_company"] },
      ],
      order: [["created_at", "DESC"]],
      limit: 5,
    });

    // 3. Program Operations
    const nowTime = new Date().toTimeString().slice(0, 5); // "HH:MM"
    const totalSessions = await EventProgram.count({ where: { event_id: eventId } });
    const completedSessions = await EventProgram.count({
      where: { event_id: eventId, end_time: { [Op.lt]: nowTime } },
    });
    const upcomingSessions = await EventProgram.count({
      where: { event_id: eventId, start_time: { [Op.gt]: nowTime } },
    });
    const liveSessions = await EventProgram.findAll({
      where: {
        event_id: eventId,
        start_time: { [Op.lte]: nowTime },
        end_time: { [Op.gte]: nowTime },
      },
      include: [{ model: Speaker, as: "speakers" }],
      limit: 5,
    });

    // 4. B2B Matchmaking Operations
    const totalB2B = await B2BMeeting.count({ where: { event_id: eventId } });
    const pendingB2B = await B2BMeeting.count({ where: { event_id: eventId, status: "PENDING" } });
    const confirmedB2B = await B2BMeeting.count({ where: { event_id: eventId, status: "ACCEPTED" } });
    const completedB2B = await B2BMeeting.count({ where: { event_id: eventId, status: "COMPLETED" } });
    const cancelledB2B = await B2BMeeting.count({ where: { event_id: eventId, status: "CANCELLED" } });

    // 5. Active Alerts
    const alerts = [];
    if (pendingB2B > 0) {
      alerts.push({
        id: "alert-b2b-pending",
        severity: "INFO",
        title: `${pendingB2B} Pending B2B Meeting Requests`,
        message: "Action required to review or facilitate company introductions.",
      });
    }
    if (occupancyRate >= 90) {
      alerts.push({
        id: "alert-exhibition-capacity",
        severity: "WARNING",
        title: `Exhibition Near Capacity (${occupancyRate}%)`,
        message: `Only ${availableSlots} booth slots remain available.`,
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        event: {
          id: event.event_id,
          title: event.title,
          edition: event.edition,
          status: event.status,
          venue: event.venue,
          startDate: event.start_date,
          endDate: event.end_date,
          daysCount: (event.days || []).length,
        },
        attendance: {
          totalApprovedRegistrations,
          totalPassesIssued: totalPasses,
          totalCheckInScans,
          totalCheckOutScans,
          uniqueAttendeesCheckedIn: distinctCheckedIn,
          attendanceRate: totalPasses > 0 ? Math.round((distinctCheckedIn / totalPasses) * 100) : 0,
          entranceBreakdown: entranceBreakdown.map((e) => ({
            entrance: e.entrance_name,
            count: parseInt(e.getDataValue("count"), 10),
          })),
          recentScans: recentScans.map((s) => ({
            id: s.id,
            attendeeName: s.pass?.registration?.applicant_name || "Guest",
            company: s.pass?.registration?.applicant_company || null,
            category: s.pass?.participant_category || "VISITOR",
            entrance: s.entrance_name,
            type: s.check_in_type,
            time: s.check_in_time,
          })),
        },
        exhibition: {
          totalSlots,
          allocatedSlots,
          availableSlots,
          reservedSlots,
          occupancyRate,
          recentAllocations: recentAllocations.map((a) => ({
            id: a.id,
            slotCode: a.slot?.slot_code,
            companyName: a.company_name || a.registration?.applicant_company,
            allocatedAt: a.allocated_at,
          })),
        },
        programs: {
          totalSessions,
          liveNow: liveSessions.length,
          upcoming: upcomingSessions,
          completed: completedSessions,
          liveSessions: liveSessions.map((p) => ({
            id: p.id,
            title: p.title,
            time: `${p.start_time} - ${p.end_time}`,
            room: p.room_hall,
            speakers: (p.speakers || []).map((s) => s.name).filter(Boolean).join(", "),
          })),
        },
        b2b: {
          total: totalB2B,
          pending: pendingB2B,
          confirmed: confirmedB2B,
          completed: completedB2B,
          cancelled: cancelledB2B,
        },
        alerts,
      },
    });
  } catch (error) {
    console.error("Error in getOperationsOverview:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getOperationsOverview,
};

