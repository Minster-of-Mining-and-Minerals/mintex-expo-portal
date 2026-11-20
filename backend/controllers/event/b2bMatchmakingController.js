"use strict";

const {
  B2BMeeting,
  Registration,
  Event,
  EventVenue,
  ExhibitionSlot,
  CompanyExhibitionProfile,
  CompanyExhibitionAllocation,
  EventNotification,
  sequelize,
} = require("../../models");
const { v4: uuidv4 } = require("uuid");
const { Op } = require("sequelize");
const { parsePagination, buildMeta } = require("../../utils/pagination");

/**
 * List companies available for B2B matchmaking
 */
const listEligibleB2BCompanies = async (req, res) => {
  try {
    const { event_id, search, category } = req.query;

    const where = {
      status: "APPROVED",
      applicant_company: { [Op.ne]: null },
    };

    if (search) {
      where[Op.or] = [
        { applicant_company: { [Op.iLike]: `%${search}%` } },
        { applicant_name: { [Op.iLike]: `%${search}%` } },
      ];
    }

    const companies = await Registration.findAll({
      where,
      attributes: [
        "id",
        "reference_number",
        "applicant_company",
        "applicant_name",
        "applicant_email",
        "applicant_phone",
      ],
      include: [
        {
          model: CompanyExhibitionAllocation,
          as: "exhibitionAllocation",
          include: [{ model: ExhibitionSlot, as: "slot" }],
        },
        {
          model: CompanyExhibitionProfile,
          as: "exhibitionProfile",
          where: category ? { company_category: category } : undefined,
          required: false,
        },
      ],
      order: [["applicant_company", "ASC"]],
      limit: 100,
    });

    return res.status(200).json({
      success: true,
      data: companies,
    });
  } catch (error) {
    console.error("Error in listEligibleB2BCompanies:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Request a new B2B meeting
 */
const requestMeeting = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const {
      event_id,
      requester_registration_id,
      target_registration_id,
      title,
      purpose,
      meeting_date,
      start_time,
      end_time,
      duration_minutes = 30,
      location_type = "BOOTH",
      location_details,
      venue_id,
      slot_id,
    } = req.body;

    if (!event_id || !requester_registration_id || !target_registration_id || !title) {
      await t.rollback();
      return res.status(400).json({
        success: false,
        message: "event_id, requester_registration_id, target_registration_id, and title are required",
      });
    }

    if (requester_registration_id === target_registration_id) {
      await t.rollback();
      return res.status(400).json({
        success: false,
        message: "A company cannot request a B2B meeting with itself",
      });
    }

    const requester = await Registration.findByPk(requester_registration_id);
    const target = await Registration.findByPk(target_registration_id);

    if (!requester || !target) {
      await t.rollback();
      return res.status(404).json({
        success: false,
        message: "Requester or target company registration not found",
      });
    }

    // Check for conflicting confirmed meetings for the same target at that exact date and time
    if (meeting_date && start_time) {
      const conflict = await B2BMeeting.findOne({
        where: {
          event_id,
          status: "ACCEPTED",
          meeting_date,
          start_time,
          [Op.or]: [
            { target_registration_id },
            { requester_registration_id },
            { target_registration_id: requester_registration_id },
            { requester_registration_id: target_registration_id },
          ],
        },
        transaction: t,
      });

      if (conflict) {
        await t.rollback();
        return res.status(409).json({
          success: false,
          message: "One of the participants already has a confirmed meeting scheduled at this time",
        });
      }
    }

    const meeting = await B2BMeeting.create(
      {
        id: uuidv4(),
        event_id,
        requester_registration_id,
        requester_company_name: requester.applicant_company || requester.applicant_name,
        requester_contact_name: requester.applicant_name,
        requester_email: requester.applicant_email,
        target_registration_id,
        target_company_name: target.applicant_company || target.applicant_name,
        target_contact_name: target.applicant_name,
        target_email: target.applicant_email,
        title,
        purpose,
        status: "PENDING",
        meeting_date,
        start_time,
        end_time,
        duration_minutes,
        location_type,
        location_details,
        venue_id: venue_id || null,
        slot_id: slot_id || null,
      },
      { transaction: t }
    );

    // Create In-App Notification for target company
    await EventNotification.create(
      {
        id: uuidv4(),
        event_id,
        recipient_email: target.applicant_email,
        title: `New B2B Meeting Request from ${requester.applicant_company || requester.applicant_name}`,
        message: `${requester.applicant_company || requester.applicant_name} has requested a B2B meeting with your company regarding "${title}".`,
        type: "B2B_MEETING",
        priority: "HIGH",
        channel: "IN_APP",
        reference_id: meeting.id,
        reference_type: "B2B_MEETING",
      },
      { transaction: t }
    );

    await t.commit();

    return res.status(201).json({
      success: true,
      message: "B2B meeting requested successfully",
      data: meeting,
    });
  } catch (error) {
    if (!t.finished) await t.rollback();
    console.error("Error in requestMeeting:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Update meeting status (ACCEPTED, REJECTED, RESCHEDULED, CANCELLED, COMPLETED)
 */
const updateMeetingStatus = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { id } = req.params;
    const { status, response_notes, meeting_date, start_time, end_time, venue_id, slot_id } = req.body;

    const validStatuses = ["PENDING", "ACCEPTED", "REJECTED", "RESCHEDULED", "CANCELLED", "COMPLETED"];
    if (!validStatuses.includes(status)) {
      await t.rollback();
      return res.status(400).json({
        success: false,
        message: `Invalid status. Must be one of: ${validStatuses.join(", ")}`,
      });
    }

    const meeting = await B2BMeeting.findByPk(id, { transaction: t });
    if (!meeting) {
      await t.rollback();
      return res.status(404).json({ success: false, message: "Meeting not found" });
    }

    // If accepting, ensure no venue or participant conflicts
    if (status === "ACCEPTED") {
      const checkDate = meeting_date || meeting.meeting_date;
      const checkTime = start_time || meeting.start_time;

      if (checkDate && checkTime) {
        const conflict = await B2BMeeting.findOne({
          where: {
            id: { [Op.ne]: id },
            event_id: meeting.event_id,
            status: "ACCEPTED",
            meeting_date: checkDate,
            start_time: checkTime,
            [Op.or]: [
              { target_registration_id: meeting.target_registration_id },
              { requester_registration_id: meeting.target_registration_id },
              { target_registration_id: meeting.requester_registration_id },
              { requester_registration_id: meeting.requester_registration_id },
            ],
          },
          transaction: t,
          lock: t.LOCK.UPDATE,
        });

        if (conflict) {
          await t.rollback();
          return res.status(409).json({
            success: false,
            message: "Cannot accept meeting: A conflicting meeting is already scheduled for that time",
          });
        }
      }
    }

    await meeting.update(
      {
        status,
        response_notes: response_notes !== undefined ? response_notes : meeting.response_notes,
        meeting_date: meeting_date !== undefined ? meeting_date : meeting.meeting_date,
        start_time: start_time !== undefined ? start_time : meeting.start_time,
        end_time: end_time !== undefined ? end_time : meeting.end_time,
        venue_id: venue_id !== undefined ? venue_id : meeting.venue_id,
        slot_id: slot_id !== undefined ? slot_id : meeting.slot_id,
        updated_at: new Date(),
      },
      { transaction: t }
    );

    // Notify the requester about the status change
    await EventNotification.create(
      {
        id: uuidv4(),
        event_id: meeting.event_id,
        recipient_email: meeting.requester_email,
        title: `B2B Meeting Update: ${meeting.title} (${status})`,
        message: `${meeting.target_company_name} has updated your meeting request to ${status}.${response_notes ? " Note: " + response_notes : ""}`,
        type: "B2B_MEETING",
        priority: status === "ACCEPTED" ? "HIGH" : "NORMAL",
        channel: "IN_APP",
        reference_id: meeting.id,
        reference_type: "B2B_MEETING",
      },
      { transaction: t }
    );

    await t.commit();

    return res.status(200).json({
      success: true,
      message: `Meeting updated to ${status} successfully`,
      data: meeting,
    });
  } catch (error) {
    if (!t.finished) await t.rollback();
    console.error("Error in updateMeetingStatus:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * List meetings with filters and pagination
 */
const listMeetings = async (req, res) => {
  try {
    const { event_id, status, registration_id, search, date } = req.query;
    const { page, limit, offset } = parsePagination(req.query);

    const where = {};
    if (event_id) where.event_id = event_id;
    if (status) where.status = status;
    if (date) where.meeting_date = date;

    if (registration_id) {
      where[Op.or] = [
        { requester_registration_id: registration_id },
        { target_registration_id: registration_id },
      ];
    }

    if (search) {
      where[Op.or] = [
        { title: { [Op.iLike]: `%${search}%` } },
        { requester_company_name: { [Op.iLike]: `%${search}%` } },
        { target_company_name: { [Op.iLike]: `%${search}%` } },
      ];
    }

    const { count, rows } = await B2BMeeting.findAndCountAll({
      where,
      include: [
        {
          model: Registration,
          as: "requesterRegistration",
          attributes: ["id", "applicant_company", "applicant_name", "applicant_email"],
        },
        {
          model: Registration,
          as: "targetRegistration",
          attributes: ["id", "applicant_company", "applicant_name", "applicant_email"],
        },
        { model: EventVenue, as: "venue" },
        { model: ExhibitionSlot, as: "slot" },
      ],
      limit,
      offset,
      order: [["created_at", "DESC"]],
      distinct: true,
    });

    return res.status(200).json({
      success: true,
      data: rows,
      meta: buildMeta(count, page, limit),
    });
  } catch (error) {
    console.error("Error in listMeetings:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * B2B Matchmaking Analytics
 */
const getB2BAnalytics = async (req, res) => {
  try {
    const { event_id } = req.query;
    const where = event_id ? { event_id } : {};

    const totalRequests = await B2BMeeting.count({ where });
    const confirmedMeetings = await B2BMeeting.count({ where: { ...where, status: "ACCEPTED" } });
    const completedMeetings = await B2BMeeting.count({ where: { ...where, status: "COMPLETED" } });
    const pendingMeetings = await B2BMeeting.count({ where: { ...where, status: "PENDING" } });
    const rejectedMeetings = await B2BMeeting.count({ where: { ...where, status: "REJECTED" } });

    // Distinct participating companies in meetings
    const uniqueRequesters = await B2BMeeting.count({
      where,
      distinct: true,
      col: "requester_registration_id",
    });

    const uniqueTargets = await B2BMeeting.count({
      where,
      distinct: true,
      col: "target_registration_id",
    });

    // Breakdown by meeting date
    const byDate = await B2BMeeting.findAll({
      where: { ...where, meeting_date: { [Op.ne]: null } },
      attributes: [
        "meeting_date",
        [sequelize.fn("COUNT", sequelize.col("id")), "count"],
      ],
      group: ["meeting_date"],
      order: [["meeting_date", "ASC"]],
    });

    return res.status(200).json({
      success: true,
      data: {
        totalRequests,
        confirmedMeetings,
        completedMeetings,
        pendingMeetings,
        rejectedMeetings,
        acceptanceRate: totalRequests > 0 ? Math.round(((confirmedMeetings + completedMeetings) / totalRequests) * 100) : 0,
        participatingCompaniesEstimate: uniqueRequesters + uniqueTargets,
        byDate: byDate.map((d) => ({
          date: d.meeting_date,
          count: parseInt(d.getDataValue("count"), 10),
        })),
      },
    });
  } catch (error) {
    console.error("Error in getB2BAnalytics:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  listEligibleB2BCompanies,
  requestMeeting,
  updateMeetingStatus,
  listMeetings,
  getB2BAnalytics,
};

