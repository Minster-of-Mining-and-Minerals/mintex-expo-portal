"use strict";

const {
  RegistrationEventPass,
  EventCheckIn,
  Registration,
  Event,
  EventDay,
  User,
  sequelize,
} = require("../../models");
const { v4: uuidv4 } = require("uuid");
const crypto = require("crypto");
const { Op } = require("sequelize");
const { parsePagination, buildMeta } = require("../../utils/pagination");

// Helper to generate secure non-guessable QR token
const generateSecureToken = () => {
  return "MNTX-" + crypto.randomBytes(16).toString("hex").toUpperCase();
};

// Helper to generate badge reference number
const generateBadgeReference = async (eventEdition) => {
  const yr = eventEdition || new Date().getFullYear();
  const rand = Math.floor(100000 + Math.random() * 900000);
  return `PASS-${yr}-${rand}`;
};

/**
 * Issue or retrieve a digital event pass for a registration
 */
const getOrCreateEventPass = async (req, res) => {
  try {
    const { registration_id, event_id } = req.body;

    if (!registration_id || !event_id) {
      return res.status(400).json({
        success: false,
        message: "registration_id and event_id are required",
      });
    }

    const registration = await Registration.findByPk(registration_id);
    if (!registration) {
      return res.status(404).json({ success: false, message: "Registration record not found" });
    }

    if (registration.status !== "APPROVED") {
      return res.status(403).json({
        success: false,
        message: `Registration must be APPROVED to issue digital pass (current status: ${registration.status})`,
      });
    }

    const event = await Event.findByPk(event_id);
    if (!event) {
      return res.status(404).json({ success: false, message: "Event not found" });
    }

    // Determine category based on card or company attributes
    let participantCategory = "VISITOR";
    let accessLevel = "STANDARD";

    if (registration.sponsorship_level_id) {
      participantCategory = "SPONSOR";
      accessLevel = "VIP";
    } else if (registration.applicant_company) {
      participantCategory = "EXHIBITOR";
      accessLevel = "EXHIBITOR";
    }

    let pass = await RegistrationEventPass.findOne({
      where: { registration_id, event_id },
      include: [
        { model: Registration, as: "registration" },
        { model: Event, as: "event" },
      ],
    });

    if (!pass) {
      const qrToken = generateSecureToken();
      const qrTokenHash = crypto.createHash("sha256").update(qrToken).digest("hex");
      const badgeRef = await generateBadgeReference(event.edition);

      pass = await RegistrationEventPass.create({
        id: uuidv4(),
        registration_id,
        event_id,
        participant_category: participantCategory,
        qr_token: qrToken,
        qr_token_hash: qrTokenHash,
        badge_reference: badgeRef,
        access_level: accessLevel,
        status: "ACTIVE",
        issued_at: new Date(),
      });

      pass = await RegistrationEventPass.findByPk(pass.id, {
        include: [
          { model: Registration, as: "registration" },
          { model: Event, as: "event" },
        ],
      });
    }

    return res.status(200).json({
      success: true,
      message: "Digital pass retrieved successfully",
      data: pass,
    });
  } catch (error) {
    console.error("Error in getOrCreateEventPass:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Get digital pass details by QR token or badge reference (Public / Pass view)
 */
const getPassByTokenOrRef = async (req, res) => {
  try {
    const { tokenOrRef } = req.params;
    const tokenHash = crypto.createHash("sha256").update(tokenOrRef).digest("hex");

    const pass = await RegistrationEventPass.findOne({
      where: {
        [Op.or]: [
          { qr_token: tokenOrRef },
          { qr_token_hash: tokenHash },
          { badge_reference: tokenOrRef },
          { id: tokenOrRef },
        ],
      },
      include: [
        {
          model: Registration,
          as: "registration",
          attributes: [
            "id",
            "reference_number",
            "applicant_name",
            "applicant_email",
            "applicant_phone",
            "applicant_company",
            "status",
          ],
        },
        {
          model: Event,
          as: "event",
          attributes: [
            "event_id",
            "title",
            "edition",
            "start_date",
            "end_date",
            "venue",
            "location",
          ],
        },
        {
          model: EventCheckIn,
          as: "checkIns",
          order: [["check_in_time", "DESC"]],
          limit: 10,
        },
      ],
    });

    if (!pass) {
      return res.status(404).json({ success: false, message: "Valid event pass not found" });
    }

    if (pass.status !== "ACTIVE") {
      return res.status(403).json({
        success: false,
        message: `Pass is ${pass.status}. Access denied.`,
      });
    }

    if (pass.registration && pass.registration.status !== "APPROVED") {
      return res.status(403).json({
        success: false,
        message: `Registration is not approved (status: ${pass.registration.status}). Access denied.`,
      });
    }

    return res.status(200).json({
      success: true,
      data: pass,
    });
  } catch (error) {
    console.error("Error in getPassByTokenOrRef:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Scan QR token or lookup manual reference to record check-in
 */
const recordCheckIn = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const {
      event_id,
      qr_token,
      badge_reference,
      registration_reference,
      entrance_name = "Main Entrance",
      scan_method = "QR",
      check_in_type = "CHECK_IN", // CHECK_IN or CHECK_OUT
      notes,
    } = req.body;

    const scannedByUserId = req.user?.user_id || null;
    const ipAddress = req.ip || req.connection?.remoteAddress;
    const deviceInfo = req.headers["user-agent"]?.substring(0, 255) || "Web Check-in Station";

    let pass = null;

    if (qr_token) {
      const tokenHash = crypto.createHash("sha256").update(qr_token).digest("hex");
      pass = await RegistrationEventPass.findOne({
        where: {
          [Op.or]: [{ qr_token }, { qr_token_hash: tokenHash }],
        },
        include: [
          { model: Registration, as: "registration" },
          { model: Event, as: "event" },
        ],
        transaction: t,
        lock: t.LOCK.UPDATE,
      });
    } else if (badge_reference) {
      pass = await RegistrationEventPass.findOne({
        where: { badge_reference },
        include: [
          { model: Registration, as: "registration" },
          { model: Event, as: "event" },
        ],
        transaction: t,
        lock: t.LOCK.UPDATE,
      });
    } else if (registration_reference) {
      const reg = await Registration.findOne({
        where: { reference_number: registration_reference },
        transaction: t,
      });
      if (reg) {
        pass = await RegistrationEventPass.findOne({
          where: { registration_id: reg.id },
          include: [
            { model: Registration, as: "registration" },
            { model: Event, as: "event" },
          ],
          transaction: t,
          lock: t.LOCK.UPDATE,
        });
      }
    }

    if (!pass) {
      await t.rollback();
      return res.status(404).json({
        success: false,
        message: "Pass not found. Invalid QR token or registration reference.",
      });
    }

    if (pass.status !== "ACTIVE") {
      await t.rollback();
      return res.status(403).json({
        success: false,
        message: `Pass is ${pass.status}. Access denied.`,
      });
    }

    if (pass.registration && pass.registration.status !== "APPROVED") {
      await t.rollback();
      return res.status(403).json({
        success: false,
        message: `Registration is not approved (status: ${pass.registration.status}). Entry denied.`,
      });
    }

    // Verify event edition matches if event_id is supplied
    if (event_id && pass.event_id !== event_id) {
      await t.rollback();
      return res.status(400).json({
        success: false,
        message: "Cross-event check-in rejected: Pass belongs to a different event edition.",
      });
    }

    // Check-out validation: must have prior check-in
    if (check_in_type === "CHECK_OUT") {
      const priorCheckIn = await EventCheckIn.findOne({
        where: {
          pass_id: pass.id,
          check_in_type: "CHECK_IN",
        },
        transaction: t,
      });
      if (!priorCheckIn) {
        await t.rollback();
        return res.status(400).json({
          success: false,
          message: "Cannot check out: Attendee has no recorded prior check-in for this pass.",
        });
      }
    }

    // Check duplicate scan within last 5 minutes at the same entrance
    if (check_in_type === "CHECK_IN") {
      const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
      const recentCheckIn = await EventCheckIn.findOne({
        where: {
          pass_id: pass.id,
          check_in_type: "CHECK_IN",
          check_in_time: { [Op.gte]: fiveMinutesAgo },
        },
        order: [["check_in_time", "DESC"]],
        transaction: t,
      });

      if (recentCheckIn) {
        await t.commit();
        return res.status(200).json({
          success: true,
          duplicate_warning: true,
          message: `Attendee was already checked in at ${recentCheckIn.entrance_name} at ${new Date(recentCheckIn.check_in_time).toLocaleTimeString()}`,
          data: {
            pass,
            check_in: recentCheckIn,
          },
        });
      }
    }

    // Record check-in log
    const checkInRecord = await EventCheckIn.create(
      {
        id: uuidv4(),
        event_id: pass.event_id,
        pass_id: pass.id,
        registration_id: pass.registration_id,
        scanned_by: scannedByUserId,
        entrance_name,
        scan_method,
        check_in_type,
        check_in_time: new Date(),
        notes,
        device_info: deviceInfo,
        ip_address: ipAddress,
      },
      { transaction: t }
    );

    await t.commit();

    return res.status(201).json({
      success: true,
      duplicate_warning: false,
      message: `${check_in_type === "CHECK_IN" ? "Checked in" : "Checked out"} successfully at ${entrance_name}`,
      data: {
        pass,
        check_in: checkInRecord,
      },
    });
  } catch (error) {
    if (!t.finished) await t.rollback();
    console.error("Error in recordCheckIn:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * List passes with pagination and search
 */
const listEventPasses = async (req, res) => {
  try {
    const { event_id, category, search, status } = req.query;
    const { page, limit, offset } = parsePagination(req.query);

    const where = {};
    if (event_id) where.event_id = event_id;
    if (category) where.participant_category = category;
    if (status) where.status = status;

    const include = [
      {
        model: Registration,
        as: "registration",
        where: search
          ? {
              [Op.or]: [
                { applicant_name: { [Op.iLike]: `%${search}%` } },
                { applicant_email: { [Op.iLike]: `%${search}%` } },
                { applicant_company: { [Op.iLike]: `%${search}%` } },
                { reference_number: { [Op.iLike]: `%${search}%` } },
              ],
            }
          : undefined,
      },
      {
        model: Event,
        as: "event",
        attributes: ["event_id", "title", "edition"],
      },
      {
        model: EventCheckIn,
        as: "checkIns",
        limit: 1,
        order: [["check_in_time", "DESC"]],
      },
    ];

    const { count, rows } = await RegistrationEventPass.findAndCountAll({
      where,
      include,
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
    console.error("Error in listEventPasses:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * List check-in activity logs
 */
const listCheckInLogs = async (req, res) => {
  try {
    const { event_id, entrance_name, check_in_type } = req.query;
    const { page, limit, offset } = parsePagination(req.query);

    const where = {};
    if (event_id) where.event_id = event_id;
    if (entrance_name) where.entrance_name = entrance_name;
    if (check_in_type) where.check_in_type = check_in_type;

    const { count, rows } = await EventCheckIn.findAndCountAll({
      where,
      include: [
        {
          model: RegistrationEventPass,
          as: "pass",
          include: [
            {
              model: Registration,
              as: "registration",
              attributes: ["id", "applicant_name", "applicant_company", "applicant_email", "reference_number"],
            },
          ],
        },
        {
          model: User,
          as: "scanner",
          attributes: ["user_id", "first_name", "last_name", "email"],
        },
      ],
      limit,
      offset,
      order: [["check_in_time", "DESC"]],
    });

    return res.status(200).json({
      success: true,
      data: rows,
      meta: buildMeta(count, page, limit),
    });
  } catch (error) {
    console.error("Error in listCheckInLogs:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Attendance Analytics
 */
const getAttendanceStats = async (req, res) => {
  try {
    const { event_id } = req.query;

    const passWhere = event_id ? { event_id } : {};
    const checkInWhere = event_id ? { event_id, check_in_type: "CHECK_IN" } : { check_in_type: "CHECK_IN" };

    const totalPasses = await RegistrationEventPass.count({ where: passWhere });
    const totalApprovedRegistrations = await Registration.count({
      where: { status: "APPROVED" },
    });

    const totalCheckInScans = await EventCheckIn.count({ where: checkInWhere });

    // Distinct passes checked in
    const distinctCheckedInPasses = await EventCheckIn.count({
      where: checkInWhere,
      distinct: true,
      col: "pass_id",
    });

    // Breakdown by participant category
    const categoryBreakdown = await RegistrationEventPass.findAll({
      where: passWhere,
      attributes: [
        "participant_category",
        [sequelize.fn("COUNT", sequelize.col("id")), "count"],
      ],
      group: ["participant_category"],
    });

    // Breakdown by entrance name
    const entranceBreakdown = await EventCheckIn.findAll({
      where: checkInWhere,
      attributes: [
        "entrance_name",
        [sequelize.fn("COUNT", sequelize.col("id")), "count"],
      ],
      group: ["entrance_name"],
    });

    return res.status(200).json({
      success: true,
      data: {
        totalApprovedRegistrations: totalApprovedRegistrations || totalPasses,
        totalPassesIssued: totalPasses,
        totalCheckInScans,
        uniqueAttendeesCheckedIn: distinctCheckedInPasses,
        remainingAttendees: Math.max(0, (totalApprovedRegistrations || totalPasses) - distinctCheckedInPasses),
        checkInRate: totalPasses > 0 ? Math.round((distinctCheckedInPasses / totalPasses) * 100) : 0,
        byCategory: categoryBreakdown.map((c) => ({
          category: c.participant_category,
          count: parseInt(c.getDataValue("count"), 10),
        })),
        byEntrance: entranceBreakdown.map((e) => ({
          entrance: e.entrance_name,
          count: parseInt(e.getDataValue("count"), 10),
        })),
      },
    });
  } catch (error) {
    console.error("Error in getAttendanceStats:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

const revokeEventPass = async (req, res) => {
  try {
    const { pass_id, reason } = req.body;
    if (!pass_id) {
      return res.status(400).json({ success: false, message: "pass_id is required" });
    }
    const pass = await RegistrationEventPass.findByPk(pass_id);
    if (!pass) {
      return res.status(404).json({ success: false, message: "Pass not found" });
    }
    pass.status = "REVOKED";
    await pass.save();
    return res.status(200).json({
      success: true,
      message: "Pass successfully revoked",
      data: pass,
    });
  } catch (error) {
    console.error("Error in revokeEventPass:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getOrCreateEventPass,
  getPassByTokenOrRef,
  recordCheckIn,
  revokeEventPass,
  listEventPasses,
  listCheckInLogs,
  getAttendanceStats,
};

