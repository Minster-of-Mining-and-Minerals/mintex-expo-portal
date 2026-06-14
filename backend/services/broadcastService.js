const { formatDisplayInZone } = require("../utils/datetime");
const { EventParticipant, EventSchedule, User, sequelize } = require("../models");
const { userCanReceiveSessionLink } = require("../utils/userPermissions");
const { DEFAULT_APP_NAME } = require("../utils/organizationBranding");
const NotificationService = require("./notifications/NotificationService");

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

        const subject = `Invitation: ${event.title} - ${schedule.title || "Session"}`;

        const frontendUrl =
          process.env.FRONTEND_URL?.replace(/\/+$/, "") ||
          process.env.APP_URL?.replace(/\/+$/, "") ||
          "http://goldenmonday.addisland.gov.et";
        const eventCardUrl = `${frontendUrl}/event-card/${participant.qr_token}`;

        const includeSessionLink = await userCanReceiveSessionLink(user.user_id);
        const sessionLinkLines =
            includeSessionLink && schedule.session_link
                ? `Session link: ${schedule.session_link}\n`
                : "";

        const text = `
Dear ${user.full_name},

You have been invited to attend the following event:

Event: ${event.title}
Session: ${schedule.title || "General Session"}
${sessionLinkLines}Start Date: ${formatDisplayInZone(schedule.start_date)}
End Date: ${formatDisplayInZone(schedule.end_date)}

Please find your digital event card and QR code for check-in at the following link:
${eventCardUrl}

Your unique attendance code is: ${participant.attendance_code}

We look forward to seeing you there.

Best regards,
${process.env.APP_NAME || DEFAULT_APP_NAME}
        `.trim();

        await NotificationService.send({
            type: "EVENT_INVITATION",
            recipient: user.email,
            phone: user.phone_number || undefined,
            subject,
            message: text,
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
