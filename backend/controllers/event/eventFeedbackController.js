"use strict";

const {
  EventFeedback,
  Event,
  EventProgram,
  Registration,
  RegistrationEventPass,
  EventCheckIn,
  ExhibitionSlot,
  B2BMeeting,
  sequelize,
} = require("../../models");
const { v4: uuidv4 } = require("uuid");
const { Op } = require("sequelize");
const { parsePagination, buildMeta } = require("../../utils/pagination");

/**
 * Public or Authenticated Feedback Submission
 */
const submitFeedback = async (req, res) => {
  try {
    const {
      event_id,
      feedback_type = "ATTENDEE",
      session_id,
      registration_id,
      rating_overall,
      rating_registration,
      rating_venue,
      rating_organization,
      rating_content,
      rating_networking,
      comments,
      suggestions,
      submitted_by_name,
      submitted_by_email,
    } = req.body;

    if (!event_id || !rating_overall) {
      return res.status(400).json({
        success: false,
        message: "event_id and rating_overall (1-5) are required",
      });
    }

    const ipAddress = req.ip || req.connection?.remoteAddress;

    // Duplicate submission check: limit 1 feedback per session/event per email/IP within 10 minutes
    if (submitted_by_email) {
      const tenMinsAgo = new Date(Date.now() - 10 * 60 * 1000);
      const recent = await EventFeedback.findOne({
        where: {
          event_id,
          feedback_type,
          submitted_by_email,
          created_at: { [Op.gte]: tenMinsAgo },
        },
      });
      if (recent) {
        return res.status(429).json({
          success: false,
          message: "You have already submitted feedback recently. Thank you!",
        });
      }
    }

    const feedback = await EventFeedback.create({
      id: uuidv4(),
      event_id,
      feedback_type,
      session_id: session_id || null,
      registration_id: registration_id || null,
      rating_overall: Math.min(5, Math.max(1, parseInt(rating_overall, 10))),
      rating_registration: rating_registration ? parseInt(rating_registration, 10) : null,
      rating_venue: rating_venue ? parseInt(rating_venue, 10) : null,
      rating_organization: rating_organization ? parseInt(rating_organization, 10) : null,
      rating_content: rating_content ? parseInt(rating_content, 10) : null,
      rating_networking: rating_networking ? parseInt(rating_networking, 10) : null,
      comments,
      suggestions,
      submitted_by_name,
      submitted_by_email,
      ip_address: ipAddress,
    });

    return res.status(201).json({
      success: true,
      message: "Feedback submitted successfully. Thank you for your evaluation!",
      data: feedback,
    });
  } catch (error) {
    console.error("Error in submitFeedback:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * List feedbacks with pagination and filtering
 */
const listFeedbacks = async (req, res) => {
  try {
    const { event_id, feedback_type, session_id } = req.query;
    const { page, limit, offset } = parsePagination(req.query);

    const where = {};
    if (event_id) where.event_id = event_id;
    if (feedback_type) where.feedback_type = feedback_type;
    if (session_id) where.session_id = session_id;

    const { count, rows } = await EventFeedback.findAndCountAll({
      where,
      include: [
        { model: Event, as: "event", attributes: ["event_id", "title", "edition"] },
        { model: EventProgram, as: "session", attributes: ["id", "title", "start_time", "end_time"] },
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
    console.error("Error in listFeedbacks:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Get feedback statistics and rating averages
 */
const getFeedbackStats = async (req, res) => {
  try {
    const { event_id } = req.query;
    const where = event_id ? { event_id } : {};

    const total = await EventFeedback.count({ where });

    const avgOverall = await EventFeedback.findOne({
      where,
      attributes: [[sequelize.fn("AVG", sequelize.col("rating_overall")), "avg"]],
    });

    const avgRegistration = await EventFeedback.findOne({
      where: { ...where, rating_registration: { [Op.ne]: null } },
      attributes: [[sequelize.fn("AVG", sequelize.col("rating_registration")), "avg"]],
    });

    const avgVenue = await EventFeedback.findOne({
      where: { ...where, rating_venue: { [Op.ne]: null } },
      attributes: [[sequelize.fn("AVG", sequelize.col("rating_venue")), "avg"]],
    });

    const avgOrganization = await EventFeedback.findOne({
      where: { ...where, rating_organization: { [Op.ne]: null } },
      attributes: [[sequelize.fn("AVG", sequelize.col("rating_organization")), "avg"]],
    });

    const avgContent = await EventFeedback.findOne({
      where: { ...where, rating_content: { [Op.ne]: null } },
      attributes: [[sequelize.fn("AVG", sequelize.col("rating_content")), "avg"]],
    });

    const avgNetworking = await EventFeedback.findOne({
      where: { ...where, rating_networking: { [Op.ne]: null } },
      attributes: [[sequelize.fn("AVG", sequelize.col("rating_networking")), "avg"]],
    });

    const scoreOverall = avgOverall?.getDataValue("avg") ? parseFloat(avgOverall.getDataValue("avg")).toFixed(1) : "0.0";
    const satisfactionRate = total > 0 ? Math.round((parseFloat(scoreOverall) / 5) * 100) : 0;

    return res.status(200).json({
      success: true,
      data: {
        totalResponses: total,
        averageOverall: parseFloat(scoreOverall),
        satisfactionRate,
        breakdown: {
          registration: avgRegistration?.getDataValue("avg") ? parseFloat(avgRegistration.getDataValue("avg")).toFixed(1) : null,
          venue: avgVenue?.getDataValue("avg") ? parseFloat(avgVenue.getDataValue("avg")).toFixed(1) : null,
          organization: avgOrganization?.getDataValue("avg") ? parseFloat(avgOrganization.getDataValue("avg")).toFixed(1) : null,
          content: avgContent?.getDataValue("avg") ? parseFloat(avgContent.getDataValue("avg")).toFixed(1) : null,
          networking: avgNetworking?.getDataValue("avg") ? parseFloat(avgNetworking.getDataValue("avg")).toFixed(1) : null,
        },
      },
    });
  } catch (error) {
    console.error("Error in getFeedbackStats:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Consolidated Executive Post-Event Report
 */
const getExecutiveReport = async (req, res) => {
  try {
    const { event_id } = req.query;

    let event = null;
    if (event_id) {
      event = await Event.findByPk(event_id);
    } else {
      event = await Event.findOne({ order: [["created_at", "DESC"]] });
    }

    if (!event) {
      return res.status(404).json({ success: false, message: "No event found for post-event report" });
    }

    const eventId = event.event_id;

    // Registrations & Attendees
    const totalRegistrations = await Registration.count();
    const approvedRegistrations = await Registration.count({ where: { status: "APPROVED" } });
    const totalPassesIssued = await RegistrationEventPass.count({ where: { event_id: eventId } });
    const uniqueAttendeesCheckedIn = await EventCheckIn.count({
      where: { event_id: eventId, check_in_type: "CHECK_IN" },
      distinct: true,
      col: "pass_id",
    });
    const totalCheckInScans = await EventCheckIn.count({
      where: { event_id: eventId, check_in_type: "CHECK_IN" },
    });

    // Exhibition
    const totalBooths = await ExhibitionSlot.count();
    const allocatedBooths = await ExhibitionSlot.count({ where: { status: "ALLOCATED" } });
    const occupancyRate = totalBooths > 0 ? Math.round((allocatedBooths / totalBooths) * 100) : 0;

    // B2B Matchmaking
    const totalMeetings = await B2BMeeting.count({ where: { event_id: eventId } });
    const completedMeetings = await B2BMeeting.count({ where: { event_id: eventId, status: "COMPLETED" } });
    const acceptedMeetings = await B2BMeeting.count({ where: { event_id: eventId, status: "ACCEPTED" } });

    // Feedback
    const totalFeedback = await EventFeedback.count({ where: { event_id: eventId } });
    const avgScore = await EventFeedback.findOne({
      where: { event_id: eventId },
      attributes: [[sequelize.fn("AVG", sequelize.col("rating_overall")), "avg"]],
    });
    const satisfactionScore = avgScore?.getDataValue("avg") ? parseFloat(avgScore.getDataValue("avg")).toFixed(1) : "N/A";

    return res.status(200).json({
      success: true,
      data: {
        event: {
          title: event.title,
          edition: event.edition,
          startDate: event.start_date,
          endDate: event.end_date,
          venue: event.venue,
        },
        metrics: {
          totalRegistrations,
          approvedRegistrations,
          totalPassesIssued,
          uniqueAttendeesCheckedIn,
          turnoutRate: approvedRegistrations > 0 ? Math.round((uniqueAttendeesCheckedIn / approvedRegistrations) * 100) : 0,
          totalCheckInScans,
          totalBooths,
          allocatedBooths,
          occupancyRate,
          totalB2BMeetings: totalMeetings,
          completedB2BMeetings: completedMeetings + acceptedMeetings,
          feedbackSubmissions: totalFeedback,
          satisfactionRating: satisfactionScore,
        },
      },
    });
  } catch (error) {
    console.error("Error in getExecutiveReport:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Export Executive Post-Event Report as CSV
 */
const exportExecutiveReportCsv = async (req, res) => {
  try {
    const { event_id } = req.query;

    const event = event_id
      ? await Event.findByPk(event_id)
      : await Event.findOne({ order: [["created_at", "DESC"]] });

    const totalRegistrations = await Registration.count();
    const approvedRegistrations = await Registration.count({ where: { status: "APPROVED" } });
    const uniqueAttendees = await EventCheckIn.count({
      where: event ? { event_id: event.event_id, check_in_type: "CHECK_IN" } : { check_in_type: "CHECK_IN" },
      distinct: true,
      col: "pass_id",
    });
    const totalBooths = await ExhibitionSlot.count();
    const allocatedBooths = await ExhibitionSlot.count({ where: { status: "ALLOCATED" } });
    const totalB2B = await B2BMeeting.count();
    const completedB2B = await B2BMeeting.count({ where: { status: { [Op.in]: ["COMPLETED", "ACCEPTED"] } } });

    const csvRows = [
      ["Metric", "Value"],
      ["Event Title", event?.title || "Mintex Expo"],
      ["Edition", event?.edition || "2026"],
      ["Venue", event?.venue || "Millennium Hall"],
      ["Total Registrations", totalRegistrations],
      ["Approved Participants", approvedRegistrations],
      ["Verified Attendees Checked In", uniqueAttendees],
      ["Turnout Rate", approvedRegistrations > 0 ? `${Math.round((uniqueAttendees / approvedRegistrations) * 100)}%` : "0%"],
      ["Total Exhibition Booths", totalBooths],
      ["Allocated Booths", allocatedBooths],
      ["Booth Occupancy Rate", totalBooths > 0 ? `${Math.round((allocatedBooths / totalBooths) * 100)}%` : "0%"],
      ["Total B2B Meetings Requested", totalB2B],
      ["Completed/Confirmed B2B Meetings", completedB2B],
    ];

    const csvContent = csvRows.map((r) => r.map((c) => `"${c}"`).join(",")).join("\n");

    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", `attachment; filename=Mintex_Expo_Executive_Report_${event?.edition || "2026"}.csv`);
    return res.status(200).send(csvContent);
  } catch (error) {
    console.error("Error in exportExecutiveReportCsv:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  submitFeedback,
  listFeedbacks,
  getFeedbackStats,
  getExecutiveReport,
  exportExecutiveReportCsv,
};

