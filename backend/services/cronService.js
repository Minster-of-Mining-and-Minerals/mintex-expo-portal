const cron = require("node-cron");
const { Event, EventSchedule, EventParticipant, sequelize } = require("../models");
const { Op } = require("sequelize");
const { syncSessionClosureStatus } = require("./sessionClosureService");
const { runAutoEscalations } = require("./issueEscalationService");
const { runSlaBreachNotifications } = require("./issueNotificationService");

/**
 * Updates EventSchedule statuses based on current time.
 * UPCOMING -> ONGOING (if now is between start and end)
 * ONGOING/UPCOMING -> COMPLETED (if now is after end)
 */
const updateEventScheduleStatuses = async () => {
    try {
        const now = new Date();

        // 1. UPCOMING -> ONGOING
        const [ongoingCount] = await EventSchedule.update(
            { status: "ONGOING" },
            {
                where: {
                    status: "UPCOMING",
                    start_date: { [Op.lte]: now },
                    end_date: { [Op.gt]: now }
                }
            }
        );

        // 2. ONGOING or UPCOMING -> COMPLETED
        const [completedCount] = await EventSchedule.update(
            { status: "COMPLETED" },
            {
                where: {
                    status: { [Op.in]: ["ONGOING", "UPCOMING"] },
                    end_date: { [Op.lte]: now }
                }
            }
        );

        if (ongoingCount > 0 || completedCount > 0) {
            console.log(`[Cron] Event Statuses: ${ongoingCount} -> ONGOING, ${completedCount} -> COMPLETED`);

            const schedulesToSync = await EventSchedule.findAll({
                where: {
                    closure_status: { [Op.ne]: "CLOSED" },
                    status: { [Op.in]: ["COMPLETED", "CANCELLED"] },
                },
                attributes: ["schedule_id"],
            });
            for (const s of schedulesToSync) {
                await syncSessionClosureStatus(s.schedule_id);
            }
        }
    } catch (error) {
        console.error("[Cron] Error updating event schedule statuses:", error);
    }
};

/**
 * Marks participants as ABSENT if they haven't checked in and the schedule has ended.
 */
const markAbsentParticipants = async () => {
    try {
        const now = new Date();

        // Find participants who are not checked in for ended schedules
        // We use a subquery to find schedule IDs that have ended
        const endedSchedules = await EventSchedule.findAll({
            attributes: ["schedule_id"],
            where: {
                end_date: { [Op.lte]: now },
            },
        });
        const endedScheduleIds = endedSchedules.map((s) => s.schedule_id);

        if (endedScheduleIds.length === 0) return;

        const [absentCount] = await EventParticipant.update(
            { 
                attendance_status: "ABSENT",
                updated_at: new Date()
            },
            {
                where: {
                    is_checked_in: false,
                    attendance_status: { [Op.ne]: "ABSENT" },
                    schedule_id: { [Op.in]: endedScheduleIds },
                }
            }
        );

        if (absentCount > 0) {
            console.log(`[Cron] Attendance: Marked ${absentCount} participants as ABSENT.`);
        }
    } catch (error) {
        console.error("[Cron] Error marking absent participants:", error);
    }
};

/**
 * Initializes all cron jobs for the application.
 */
const initCronJobs = () => {
    // Run every minute
    cron.schedule("* * * * *", async () => {
        await updateEventScheduleStatuses();
        await markAbsentParticipants();
    });

    cron.schedule("*/15 * * * *", async () => {
        try {
            const count = await runAutoEscalations();
            if (count > 0) {
                console.log(`[Cron] Auto-escalated ${count} issue(s).`);
            }
        } catch (error) {
            console.error("[Cron] Issue auto-escalation error:", error);
        }
    });

    cron.schedule("*/5 * * * *", async () => {
        try {
            const count = await runSlaBreachNotifications();
            if (count > 0) {
                console.log(`[Cron] SLA breach notifications sent for ${count} issue(s).`);
            }
        } catch (error) {
            console.error("[Cron] SLA breach notification error:", error);
        }
    });

    console.log(" Cron service initialized (running every minute)");
};

module.exports = {
    initCronJobs,
    updateEventScheduleStatuses,
    markAbsentParticipants
};
