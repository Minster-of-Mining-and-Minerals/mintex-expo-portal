const crypto = require("crypto");
const { v4: uuidv4 } = require("uuid");
const { Op } = require("sequelize");
const { EventParticipant, User } = require("../models");
const { getDescendantStructureIds } = require("../utils/structureTree");
const { sendInvitationEmail } = require("./broadcastService");

const generateAttendanceCode = () =>
    crypto.randomBytes(8).toString("hex").toUpperCase();

const generateQRToken = (userId, scheduleId) => {
    const data = `${userId}:${scheduleId}:${Date.now()}`;
    return crypto.createHash("sha256").update(data).digest("hex");
};

/**
 * Registers all active users under a structure (and descendants) for a schedule,
 * then broadcasts invitation emails asynchronously.
 */
async function autoRegisterAndBroadcastForSchedule(scheduleId, eventStructureId) {
    const structureIds = await getDescendantStructureIds(eventStructureId);

    const users = await User.findAll({
        where: {
            structure_id: { [Op.in]: structureIds },
            is_active: true,
        },
        attributes: ["user_id"],
    });

    const participants = [];
    const errors = [];

    for (const user of users) {
        try {
            const existing = await EventParticipant.findOne({
                where: {
                    user_id: user.user_id,
                    schedule_id: scheduleId,
                },
            });

            if (existing) {
                continue;
            }

            const participant = await EventParticipant.create({
                participant_id: uuidv4(),
                user_id: user.user_id,
                schedule_id: scheduleId,
                attendance_code: generateAttendanceCode(),
                qr_token: generateQRToken(user.user_id, scheduleId),
                invitation_status: "PENDING",
                attendance_status: "ABSENT",
                is_checked_in: false,
                created_at: new Date(),
                updated_at: new Date(),
            });

            participants.push(participant);
        } catch (error) {
            errors.push({ userId: user.user_id, message: error.message });
        }
    }

    for (const participant of participants) {
        sendInvitationEmail(participant.participant_id).catch((err) =>
            console.error(
                `Schedule auto-broadcast failed for ${participant.participant_id}:`,
                err
            )
        );
    }

    return {
        registered_count: participants.length,
        skipped_count: users.length - participants.length - errors.length,
        error_count: errors.length,
        errors,
    };
}

module.exports = { autoRegisterAndBroadcastForSchedule };
