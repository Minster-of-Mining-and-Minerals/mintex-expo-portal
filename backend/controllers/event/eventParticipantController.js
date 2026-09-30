const {
    EventParticipant,
    EventSchedule,
    Event,
    sequelize,
} = require("../../models");
const { v4: uuidv4, validate: isUuid } = require("uuid");
const { Op } = require("sequelize");
const crypto = require("crypto");
const { generateAttendanceCode } = require("../../utils/attendanceCode");
const { parsePagination, buildMeta } = require("../../utils/pagination");
const { parsePhoneNumberFromString } = require("libphonenumber-js");

// Helper function to generate QR token
const generateQRToken = (scheduleId, phone) => {
    const data = `${scheduleId}:${phone}:${Date.now()}`;
    return crypto.createHash('sha256').update(data).digest('hex');
};

const normalizePhone = (phone) => {
    try {
        const phoneNumber = parsePhoneNumberFromString(phone, "ET");
        if (phoneNumber) {
            return phoneNumber.format("E.164");
        }
        return phone.replace(/\s+/g, "");
    } catch (e) {
        return phone.replace(/\s+/g, "");
    }
};

const registerPublicParticipant = async (req, res) => {
    const t = await sequelize.transaction();
    try {
        const { schedule_id } = req.params;
        let { full_name, phone } = req.body;

        if (!isUuid(schedule_id)) {
            await t.rollback();
            return res.status(400).json({ success: false, message: "Invalid schedule ID format" });
        }

        if (!full_name || !phone) {
            await t.rollback();
            return res.status(400).json({ success: false, message: "Full name and phone number are required" });
        }
        
        full_name = full_name.trim();
        if (full_name.length < 3) {
            await t.rollback();
            return res.status(400).json({ success: false, message: "Full name is too short" });
        }

        let profile_picture = null;
        if (req.file) {
            profile_picture = req.file.filename;
        } else if (req.body.profile_picture) {
             profile_picture = req.body.profile_picture;
        }

        if (!profile_picture) {
            await t.rollback();
            return res.status(400).json({ success: false, message: "Profile picture is required" });
        }

        const normalized_phone = normalizePhone(phone);

        const schedule = await EventSchedule.findByPk(schedule_id, { transaction: t });
        if (!schedule) {
            await t.rollback();
            return res.status(404).json({ success: false, message: "Session not found" });
        }

        // Check for duplicates in this session
        const existing = await EventParticipant.findOne({
            where: { schedule_id, normalized_phone },
            transaction: t
        });

        if (existing) {
            await t.rollback();
            return res.status(409).json({ success: false, message: "This phone number is already registered for this session." });
        }

        const attendance_code = await generateAttendanceCode();
        const qr_token = generateQRToken(schedule_id, normalized_phone);

        const participant = await EventParticipant.create(
            {
                schedule_id,
                full_name,
                phone,
                normalized_phone,
                profile_picture,
                attendance_code,
                qr_token,
                invitation_status: "CONFIRMED", // Auto confirmed for public
            },
            { transaction: t }
        );

        await t.commit();

        return res.status(201).json({
            success: true,
            message: "Registration successful",
            data: participant
        });
    } catch (error) {
        await t.rollback();
        console.error("Error registering participant:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to register participant",
            error: error.message,
        });
    }
};

const getScheduleParticipants = async (req, res) => {
    try {
        const { schedule_id } = req.params;
        const { invitation_status, attendance_status, is_checked_in } = req.query;

        if (!isUuid(schedule_id)) {
            return res.status(400).json({ success: false, message: "Invalid schedule ID format" });
        }

        const { search } = req.query;
        const { page, limit, offset } = parsePagination(req.query);

        const whereClause = { schedule_id };
        if (invitation_status) whereClause.invitation_status = invitation_status;
        if (attendance_status) whereClause.attendance_status = attendance_status;
        if (is_checked_in !== undefined) whereClause.is_checked_in = is_checked_in === "true";

        if (search && String(search).trim()) {
            const term = String(search).trim();
            whereClause[Op.or] = [
                { full_name: { [Op.iLike]: `%${term}%` } },
                { phone: { [Op.iLike]: `%${term}%` } },
                { attendance_code: { [Op.iLike]: `%${term}%` } },
            ];
        }

        const { count, rows: participants } = await EventParticipant.findAndCountAll({
            where: whereClause,
            include: [
                {
                    model: EventSchedule,
                    as: "schedule",
                    attributes: ["schedule_id", "title", "start_date", "end_date", "session_link", "status"],
                },
            ],
            order: [["created_at", "DESC"]],
            limit,
            offset,
            distinct: true,
        });

        return res.status(200).json({
            success: true,
            message: "Participants fetched successfully",
            data: participants,
            meta: buildMeta(count, page, limit),
        });
    } catch (error) {
        console.error("Error fetching participants:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch participants",
            error: error.message,
        });
    }
};

const getParticipantById = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isUuid(id)) {
            return res.status(400).json({ success: false, message: "Invalid participant ID format" });
        }

        const participant = await EventParticipant.findByPk(id, {
            include: [
                {
                    model: EventSchedule,
                    as: "schedule",
                },
            ],
        });

        if (!participant) {
            return res.status(404).json({ success: false, message: "Participant not found" });
        }

        return res.status(200).json({
            success: true,
            message: "Participant fetched successfully",
            data: participant,
        });
    } catch (error) {
        console.error("Error fetching participant:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch participant",
            error: error.message,
        });
    }
};

const updateInvitationStatus = async (req, res) => {
    const t = await sequelize.transaction();
    try {
        const { id } = req.params;
        const { invitation_status } = req.body;

        if (!isUuid(id)) {
            await t.rollback();
            return res.status(400).json({ success: false, message: "Invalid participant ID format" });
        }

        const validStatuses = ["PENDING", "SENT", "CONFIRMED", "CANCELLED"];
        if (!validStatuses.includes(invitation_status)) {
            await t.rollback();
            return res.status(400).json({ success: false, message: "Invalid invitation status" });
        }

        const participant = await EventParticipant.findByPk(id, { transaction: t });
        if (!participant) {
            await t.rollback();
            return res.status(404).json({ success: false, message: "Participant not found" });
        }

        await participant.update({ invitation_status, updated_at: new Date() }, { transaction: t });
        await t.commit();

        return res.status(200).json({
            success: true,
            message: "Invitation status updated successfully",
            data: participant,
        });
    } catch (error) {
        if (!t.finished) await t.rollback();
        console.error("Error updating invitation status:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to update invitation status",
            error: error.message,
        });
    }
};

const getParticipantQRCode = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isUuid(id)) {
            return res.status(400).json({ success: false, message: "Invalid participant ID format" });
        }

        const participant = await EventParticipant.findByPk(id, {
            include: [
                {
                    model: EventSchedule,
                    as: "schedule",
                    attributes: ["schedule_id", "title", "start_date", "end_date", "session_link"],
                },
            ],
        });

        if (!participant) {
            return res.status(404).json({ success: false, message: "Participant not found" });
        }

        const qrData = {
            participant_id: participant.participant_id,
            attendance_code: participant.attendance_code,
            qr_token: participant.qr_token,
            user_name: participant.full_name,
            schedule_title: participant.schedule.title,
        };

        return res.status(200).json({
            success: true,
            message: "QR code info fetched successfully",
            data: {
                qr_token: participant.qr_token,
                attendance_code: participant.attendance_code,
                qr_data: qrData,
                qr_image_url: `/api/qr/generate/${participant.participant_id}`,
            },
        });
    } catch (error) {
        console.error("Error fetching QR code:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch QR code info",
            error: error.message,
        });
    }
};

const removeParticipant = async (req, res) => {
    const t = await sequelize.transaction();
    try {
        const { id } = req.params;

        if (!isUuid(id)) {
            await t.rollback();
            return res.status(400).json({ success: false, message: "Invalid participant ID format" });
        }

        const participant = await EventParticipant.findByPk(id, { transaction: t });
        if (!participant) {
            await t.rollback();
            return res.status(404).json({ success: false, message: "Participant not found" });
        }

        await participant.destroy({ transaction: t });
        await t.commit();

        return res.status(200).json({
            success: true,
            message: "Participant removed successfully",
        });
    } catch (error) {
        if (!t.finished) await t.rollback();
        console.error("Error removing participant:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to remove participant",
            error: error.message,
        });
    }
};

const getParticipantByToken = async (req, res) => {
    try {
        const { token } = req.params;

        const participant = await EventParticipant.findOne({
            where: { qr_token: token },
            include: [
                {
                    model: EventSchedule,
                    as: "schedule",
                    include: [
                        {
                            model: Event,
                            as: "event",
                            attributes: ["event_id", "title", "description"]
                        }
                    ]
                },
            ],
        });

        if (!participant) {
            return res.status(404).json({ success: false, message: "Participant not found" });
        }

        return res.status(200).json({
            success: true,
            message: "Participant fetched successfully",
            data: participant,
        });
    } catch (error) {
        console.error("Error fetching participant by token:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch participant",
            error: error.message,
        });
    }
};

const getMyParticipations = async (req, res) => {
    return res.status(403).json({
        success: false,
        message: "This endpoint is disabled.",
    });
};

module.exports = {
    registerPublicParticipant,
    getScheduleParticipants,
    getParticipantById,
    updateInvitationStatus,
    getParticipantQRCode,
    removeParticipant,
    getParticipantByToken,
    getMyParticipations,
};