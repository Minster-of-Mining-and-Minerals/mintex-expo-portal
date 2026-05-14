const { sendEmail } = require("../utils/sendEmail");
const { EventParticipant, EventSchedule, User, sequelize } = require("../models");

/**
 * Sends an invitation email to a participant and updates their status to SENT.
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
                    attributes: ["full_name", "email"],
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

        // Link to the public event card with QR code
        // We strip /pms if it exists in FRONTEND_URL to avoid double paths if the frontend handle it differently
        const frontendUrl = process.env.FRONTEND_URL?.replace(/\/+$/, "") || "http://localhost:3000";
        const eventCardUrl = `${frontendUrl}/event-card/${participant.qr_token}`;

        const text = `
Dear ${user.full_name},

You have been invited to attend the following event:

Event: ${event.title}
Session: ${schedule.title || "General Session"}
Location: ${schedule.location || "N/A"}
Start Date: ${new Date(schedule.start_date).toLocaleString()}
End Date: ${new Date(schedule.end_date).toLocaleString()}

Please find your digital event card and QR code for check-in at the following link:
${eventCardUrl}

Your unique attendance code is: ${participant.attendance_code}

We look forward to seeing you there.

Best regards,
${process.env.APP_NAME || "Event Management System"}
        `;

        await sendEmail(user.email, subject, text);

        // Update status to SENT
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
