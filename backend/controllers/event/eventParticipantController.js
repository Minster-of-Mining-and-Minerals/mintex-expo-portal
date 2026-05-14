const { EventParticipant, EventSchedule, User, sequelize } = require("../../models");
const { v4: uuidv4, validate: isUuid } = require("uuid");
const { Op } = require("sequelize");
const crypto = require("crypto");
const { sendInvitationEmail } = require("../../services/broadcastService");

// Helper function to generate unique attendance code
const generateAttendanceCode = () => {
    return crypto.randomBytes(8).toString('hex').toUpperCase();
};

// Helper function to generate QR token
const generateQRToken = (userId, scheduleId) => {
    const data = `${userId}:${scheduleId}:${Date.now()}`;
    return crypto.createHash('sha256').update(data).digest('hex');
};

// Register participants for a schedule
const registerParticipants = async (req, res) => {
    const t = await sequelize.transaction();
    try {
        const { schedule_id, user_ids } = req.body;

        if (!isUuid(schedule_id)) {
            await t.rollback();
            return res.status(400).json({
                success: false,
                message: "Invalid schedule ID format",
            });
        }

        // Validate schedule exists
        const schedule = await EventSchedule.findByPk(schedule_id, { transaction: t });
        if (!schedule) {
            await t.rollback();
            return res.status(404).json({
                success: false,
                message: "Schedule not found",
            });
        }

        // Validate users exist
        const users = await User.findAll({
            where: { user_id: user_ids },
            transaction: t,
        });

        if (users.length !== user_ids.length) {
            await t.rollback();
            return res.status(400).json({
                success: false,
                message: "One or more users not found",
            });
        }

        const participants = [];
        const errors = [];

        for (const userId of user_ids) {
            try {
                // Check if already registered
                const existing = await EventParticipant.findOne({
                    where: {
                        user_id: userId,
                        schedule_id: schedule_id,
                    },
                    transaction: t,
                });

                if (existing) {
                    errors.push({ userId, message: "Already registered" });
                    continue;
                }

                const participant = await EventParticipant.create(
                    {
                        participant_id: uuidv4(),
                        user_id: userId,
                        schedule_id: schedule_id,
                        attendance_code: generateAttendanceCode(),
                        qr_token: generateQRToken(userId, schedule_id),
                        invitation_status: "PENDING",
                        attendance_status: "ABSENT",
                        is_checked_in: false,
                        created_at: new Date(),
                        updated_at: new Date(),
                    },
                    { transaction: t }
                );

                participants.push(participant);
            } catch (error) {
                errors.push({ userId, message: error.message });
            }
        }

        await t.commit();

        // Broadcast invitations asynchronously
        for (const participant of participants) {
            sendInvitationEmail(participant.participant_id).catch(err =>
                console.error(`Post-registration broadcast failed for ${participant.participant_id}:`, err)
            );
        }

        return res.status(201).json({
            success: true,
            message: `${participants.length} participants registered successfully`,
            data: {
                registered: participants,
                errors: errors,
            },
        });
    } catch (error) {
        if (!t.finished) await t.rollback();
        console.error("Error registering participants:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to register participants",
            error: error.message,
        });
    }
};

// Get all participants for a schedule
const getScheduleParticipants = async (req, res) => {
    try {
        const { schedule_id } = req.params;
        const { invitation_status, attendance_status, is_checked_in } = req.query;

        if (!isUuid(schedule_id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid schedule ID format",
            });
        }

        const whereClause = { schedule_id };
        if (invitation_status) whereClause.invitation_status = invitation_status;
        if (attendance_status) whereClause.attendance_status = attendance_status;
        if (is_checked_in !== undefined) whereClause.is_checked_in = is_checked_in === "true";

        const participants = await EventParticipant.findAll({
            where: whereClause,
            include: [
                {
                    model: User,
                    as: "user",
                    attributes: ["user_id", "full_name", "email", "phone_number", "profile_image"],
                },
                {
                    model: EventSchedule,
                    as: "schedule",
                    attributes: ["schedule_id", "title", "start_date", "end_date", "location"],
                },
            ],
            order: [["created_at", "DESC"]],
        });

        return res.status(200).json({
            success: true,
            message: "Participants fetched successfully",
            data: participants,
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

// Get participant by ID
const getParticipantById = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isUuid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid participant ID format",
            });
        }

        const participant = await EventParticipant.findByPk(id, {
            include: [
                {
                    model: User,
                    as: "user",
                    attributes: ["user_id", "full_name", "email", "phone_number"],
                },
                {
                    model: EventSchedule,
                    as: "schedule",
                },
            ],
        });

        if (!participant) {
            return res.status(404).json({
                success: false,
                message: "Participant not found",
            });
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

// Update participant invitation status
const updateInvitationStatus = async (req, res) => {
    const t = await sequelize.transaction();
    try {
        const { id } = req.params;
        const { invitation_status } = req.body;

        if (!isUuid(id)) {
            await t.rollback();
            return res.status(400).json({
                success: false,
                message: "Invalid participant ID format",
            });
        }

        const validStatuses = ["PENDING", "SENT", "CONFIRMED", "CANCELLED"];
        if (!validStatuses.includes(invitation_status)) {
            await t.rollback();
            return res.status(400).json({
                success: false,
                message: "Invalid invitation status",
            });
        }

        const participant = await EventParticipant.findByPk(id, { transaction: t });
        if (!participant) {
            await t.rollback();
            return res.status(404).json({
                success: false,
                message: "Participant not found",
            });
        }

        await participant.update(
            {
                invitation_status,
                updated_at: new Date(),
            },
            { transaction: t }
        );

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

// Get participant QR code info
const getParticipantQRCode = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isUuid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid participant ID format",
            });
        }

        const participant = await EventParticipant.findByPk(id, {
            include: [
                {
                    model: User,
                    as: "user",
                    attributes: ["user_id", "full_name", "email"],
                },
                {
                    model: EventSchedule,
                    as: "schedule",
                    attributes: ["schedule_id", "title", "start_date", "end_date", "location"],
                },
            ],
        });

        if (!participant) {
            return res.status(404).json({
                success: false,
                message: "Participant not found",
            });
        }

        // Generate QR data URL (simplified - in production use QR code library)
        const qrData = {
            participant_id: participant.participant_id,
            attendance_code: participant.attendance_code,
            qr_token: participant.qr_token,
            user_name: participant.user.full_name,
            schedule_title: participant.schedule.title,
        };

        return res.status(200).json({
            success: true,
            message: "QR code info fetched successfully",
            data: {
                qr_token: participant.qr_token,
                attendance_code: participant.attendance_code,
                qr_data: qrData,
                // In production, generate actual QR code image URL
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

// Remove participant from schedule
const removeParticipant = async (req, res) => {
    const t = await sequelize.transaction();
    try {
        const { id } = req.params;

        if (!isUuid(id)) {
            await t.rollback();
            return res.status(400).json({
                success: false,
                message: "Invalid participant ID format",
            });
        }

        const participant = await EventParticipant.findByPk(id, { transaction: t });
        if (!participant) {
            await t.rollback();
            return res.status(404).json({
                success: false,
                message: "Participant not found",
            });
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

// Get participant by QR token
const getParticipantByToken = async (req, res) => {
    try {
        const { token } = req.params;

        const participant = await EventParticipant.findOne({
            where: { qr_token: token },
            include: [
                {
                    model: User,
                    as: "user",
                    attributes: ["user_id", "full_name", "email", "phone_number"],
                },
                {
                    model: EventSchedule,
                    as: "schedule",
                    include: [
                        {
                            model: sequelize.models.Event,
                            as: "event",
                            attributes: ["event_id", "title", "description"]
                        }
                    ]
                },
            ],
        });

        if (!participant) {
            return res.status(404).json({
                success: false,
                message: "Participant not found",
            });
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

// Get my participations
const getMyParticipations = async (req, res) => {
    try {
        const userId = req.user.user_id;

        const participants = await EventParticipant.findAll({
            where: { user_id: userId },
            include: [
                {
                    model: EventSchedule,
                    as: "schedule",
                    include: [
                        {
                            model: sequelize.models.Event,
                            as: "event",
                            attributes: ["event_id", "title", "description"]
                        }
                    ]
                },
            ],
            order: [["created_at", "DESC"]],
        });

        return res.status(200).json({
            success: true,
            message: "My participations fetched successfully",
            data: participants,
        });
    } catch (error) {
        console.error("Error fetching my participations:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch my participations",
            error: error.message,
        });
    }
};

// Broadcast invitation manually
const broadcastInvitation = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isUuid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid participant ID format",
            });
        }

        const participant = await EventParticipant.findByPk(id);
        if (!participant) {
            return res.status(404).json({
                success: false,
                message: "Participant not found",
            });
        }

        await sendInvitationEmail(id);

        return res.status(200).json({
            success: true,
            message: "Invitation broadcasted successfully to the user",
        });
    } catch (error) {
        console.error("Error broadcasting invitation:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to broadcast invitation",
            error: error.message,
        });
    }
};

module.exports = {
    registerParticipants,
    getScheduleParticipants,
    getParticipantById,
    updateInvitationStatus,
    getParticipantQRCode,
    removeParticipant,
    getParticipantByToken,
    getMyParticipations,
    broadcastInvitation,
};