const { formatSessionInvitationDateTimeRange } = require("../utils/datetime");
const { EventParticipant, EventSchedule, User, sequelize } = require("../models");
const { userCanReceiveSessionLink } = require("../utils/userPermissions");
const NotificationService = require("./notifications/NotificationService");
const { eventInvitation } = require("./notifications/templates");

/**
 * Sends an invitation to a participant (email and/or SMS per system settings)
 * and updates their status to SENT.
 * @param {string} participantId - The UUID of the participant.
 * @returns {Promise<boolean>} - True if successful.
 */
const sendInvitationEmail = async (participantId) => {
    try {
        const participant = await EventParticipant.findByPk(participantId, {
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
                        }
                    ]
                }
            ]
        });

        if (!participant) throw new Error("Participant not found");

        const user = participant.user;
        const schedule = participant.schedule;
        const event = schedule?.event;

        if (!user || !schedule || !event) {
            throw new Error("Required information (user, schedule, or event) is missing");
        }

        const frontendUrl =
          process.env.FRONTEND_URL?.replace(/\/+$/, "") ||
          process.env.APP_URL?.replace(/\/+$/, "") ||
          "http://goldenmonday.addisland.gov.et";
        const eventCardUrl = `${frontendUrl}/event-card/${participant.qr_token}`;

        const includeSessionLink = await userCanReceiveSessionLink(user.user_id);
        const sessionTopic =
            schedule.topic?.trim() ||
            schedule.title?.trim() ||
            "General Session";

        const { subject, message } = eventInvitation({
            eventTitle: event.title,
            sessionTopic,
            presenter: schedule.presenter,
            sessionLink:
                includeSessionLink && schedule.session_link
                    ? schedule.session_link
                    : "",
            startDateTimeRange: formatSessionInvitationDateTimeRange(
                schedule.start_date,
                schedule.end_date
            ),
            eventCardUrl,
            attendanceCode: participant.attendance_code,
        });

        await NotificationService.send({
            type: "EVENT_INVITATION",
            recipient: user.email,
            phone: user.phone_number || undefined,
            subject,
            message,
            metadata: {
                participantId,
                scheduleId: schedule.schedule_id,
                eventId: event.event_id,
            },
        });

        await participant.update({
            invitation_status: "SENT",
            updated_at: new Date()
        });

        return true;
    } catch (error) {
        console.error(`Error broadcasting invitation to participant ${participantId}:`, error);
        throw error;
    }
};

module.exports = { sendInvitationEmail };
