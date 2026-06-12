const crypto = require("crypto");
const { v4: uuidv4 } = require("uuid");
const { Op } = require("sequelize");
const { EventParticipant, User } = require("../models");
const { getDescendantStructureIds } = require("../utils/structureTree");
const { getUserIdsWithPermission } = require("../utils/userPermissions");
const { sendInvitationEmail } = require("./broadcastService");
const { generateUniqueAttendanceCode } = require("../utils/attendanceCode");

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

    const userIds = users.map((u) => u.user_id);
    const autoPresentUserIds = await getUserIdsWithPermission(
        userIds,
        "event_schedules",
        "auto_present"
    );

    const participants = [];
    const errors = [];
    const now = new Date();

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

            const autoPresent = autoPresentUserIds.has(user.user_id);

            const attendanceCode = await generateUniqueAttendanceCode(EventParticipant);

            const participant = await EventParticipant.create({
                participant_id: uuidv4(),
                user_id: user.user_id,
                schedule_id: scheduleId,
                attendance_code: attendanceCode,
                qr_token: generateQRToken(user.user_id, scheduleId),
                invitation_status: "PENDING",
                attendance_status: autoPresent ? "PRESENT" : "ABSENT",
                is_checked_in: autoPresent,
                checked_in_at: autoPresent ? now : null,
                check_in_method: autoPresent ? "MANUAL" : null,
                created_at: now,
                updated_at: now,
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
