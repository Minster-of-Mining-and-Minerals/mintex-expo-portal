const {
    EventParticipant,
    EventSchedule,
    User,
    Structure,
    Attachment,
    sequelize,
} = require("../../models");
const {
    formatUserWithProfileImage,
    getProfileImageInclude,
} = require("../../utils/userProfileImage");
const {
    participantReloadInclude,
    serializeAbsencePermissionFields,
} = require("../../services/absencePermissionService");
const { v4: uuidv4, validate: isUuid } = require("uuid");
const { Op } = require("sequelize");
const crypto = require("crypto");
const { sendInvitationEmail } = require("../../services/broadcastService");
const { getDescendantStructureIds } = require("../../utils/structureTree");
const { userCanReceiveSessionLink } = require("../../utils/userPermissions");
const {
    parsePagination,
    buildMeta,
} = require("../../utils/pagination");

function serializeParticipantUser(participant) {
    const plain = participant.get
        ? participant.get({ plain: true })
        : { ...participant };
    if (plain.user) {
        plain.user = formatUserWithProfileImage(plain.user);
    }
    return plain;
}

async function maskParticipantSessionLink(participant) {
    const data = participant.get
        ? participant.get({ plain: true })
        : { ...participant };
    const canView = await userCanReceiveSessionLink(data.user_id);
    data.can_view_session_link = canView;
    if (!canView && data.schedule) {
        data.schedule = { ...data.schedule, session_link: null };
    }
    return data;
}

// Helper function to generate unique attendance code
const generateAttendanceCode = () => {
    return crypto.randomBytes(8).toString('hex').toUpperCase();
};

// Helper function to generate QR token
const generateQRToken = (userId, scheduleId) => {
    const data = `${userId}:${scheduleId}:${Date.now()}`;
    return crypto.createHash('sha256').update(data).digest('hex');
};

// Manual registration is disabled — participants are auto-assigned on schedule creation
const registerParticipants = async (req, res) => {
    return res.status(403).json({
        success: false,
        message:
            "Manual participant registration is disabled. Users are automatically invited when a schedule is created for a sector.",
    });
};

// Get all participants for a schedule
const getScheduleParticipants = async (req, res) => {
    try {
        const { schedule_id } = req.params;
        const {
            invitation_status,
            attendance_status,
            is_checked_in,
            structure_id,
            absence_permission_status,
        } = req.query;

        if (!isUuid(schedule_id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid schedule ID format",
            });
        }

        const { search, page: pageQuery, limit: limitQuery } = req.query;
        const { page, limit, offset } = parsePagination(req.query);

        const whereClause = { schedule_id };
        if (invitation_status) whereClause.invitation_status = invitation_status;
        if (attendance_status) whereClause.attendance_status = attendance_status;
        if (is_checked_in !== undefined) whereClause.is_checked_in = is_checked_in === "true";

        const permissionFilter = String(absence_permission_status || "").toLowerCase();
        if (permissionFilter === "permitted") {
            whereClause.attendance_status = attendance_status || "ABSENT";
            whereClause.absence_permission_category_id = { [Op.ne]: null };
        } else if (permissionFilter === "not_permitted") {
            whereClause.attendance_status = attendance_status || "ABSENT";
            whereClause.absence_permission_category_id = null;
        }

        const userInclude = {
            model: User,
            as: "user",
            attributes: [
                "user_id",
                "full_name",
                "email",
                "phone_number",
                "profile_image_attachment_id",
                "structure_id",
            ],
            include: [
                {
                    model: Structure,
                    as: "structure",
                    attributes: ["structure_id", "name", "parent_id", "level"],
                },
                getProfileImageInclude(Attachment),
            ],
        };

        const userWhere = {};

        if (structure_id) {
            if (!isUuid(structure_id)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid structure ID format",
                });
            }
            const structureIds = await getDescendantStructureIds(structure_id);
            userWhere.structure_id = { [Op.in]: structureIds };
        }

        if (search && String(search).trim()) {
            const term = String(search).trim();
            userWhere[Op.or] = [
                { full_name: { [Op.iLike]: `%${term}%` } },
                { email: { [Op.iLike]: `%${term}%` } },
                { phone_number: { [Op.iLike]: `%${term}%` } },
            ];
        }

        if (Object.keys(userWhere).length) {
            userInclude.where = userWhere;
            userInclude.required = true;
        }

        const { count, rows: participants } = await EventParticipant.findAndCountAll({
            where: whereClause,
            include: [
                userInclude,
                {
                    model: EventSchedule,
                    as: "schedule",
                    attributes: [
                        "schedule_id",
                        "title",
                        "start_date",
                        "end_date",
                        "session_link",
                        "status",
                    ],
                },
                ...participantReloadInclude,
            ],
            order: [["created_at", "DESC"]],
            limit,
            offset,
            distinct: true,
        });

        const data = await Promise.all(
            participants.map(async (p) => {
                const masked = await maskParticipantSessionLink(
                    serializeParticipantUser(p)
                );
                return serializeAbsencePermissionFields(masked);
            })
        );

        return res.status(200).json({
            success: true,
            message: "Participants fetched successfully",
            data,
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
                    attributes: [
                        "user_id",
                        "full_name",
                        "email",
                        "phone_number",
                        "profile_image_attachment_id",
                    ],
                    include: [getProfileImageInclude(Attachment)],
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
            data: await maskParticipantSessionLink(
                serializeParticipantUser(participant)
            ),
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
                    attributes: ["schedule_id", "title", "start_date", "end_date", "session_link"],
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

        const data = await maskParticipantSessionLink(participant);

        return res.status(200).json({
            success: true,
            message: "Participant fetched successfully",
            data,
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

        const data = await Promise.all(
            participants.map((p) => maskParticipantSessionLink(p))
        );

        return res.status(200).json({
            success: true,
            message: "My participations fetched successfully",
            data,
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