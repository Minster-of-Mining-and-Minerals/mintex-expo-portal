const { EventSchedule, Event, User, sequelize } = require("../../models");
const { v4: uuidv4, validate: isUuid } = require("uuid");
const { Op } = require("sequelize");
const {
    autoRegisterAndBroadcastForSchedule,
} = require("../../services/scheduleParticipantService");
const { syncSessionClosureStatus } = require("../../services/sessionClosureService");
const {
    parseScheduleDate,
    isValidScheduleWindow,
    resolveScheduleStatus,
} = require("../../utils/scheduleStatus");
const { schedulesOverlap, parseUtcIso } = require("../../utils/datetime");
const {
    parsePagination,
    buildMeta,
    buildSearchCondition,
    mergeWhere,
} = require("../../utils/pagination");

async function assertNoScheduleOverlap(eventId, start, end, excludeScheduleId, transaction) {
    const candidates = await EventSchedule.findAll({
        where: {
            event_id: eventId,
            status: { [Op.ne]: "CANCELLED" },
            ...(excludeScheduleId ? { schedule_id: { [Op.ne]: excludeScheduleId } } : {}),
        },
        transaction,
    });

    for (const existing of candidates) {
        const existingStart = parseScheduleDate(existing.start_date);
        const existingEnd = parseScheduleDate(existing.end_date);
        if (
            existingStart &&
            existingEnd &&
            schedulesOverlap(start, end, existingStart, existingEnd)
        ) {
            const err = new Error(
                "This session overlaps an existing schedule for this event."
            );
            err.status = 409;
            throw err;
        }
    }
}

// Create schedule for an event
const createSchedule = async (req, res) => {
    const t = await sequelize.transaction();
    try {
        const {
            event_id,
            topic,
            presenter,
            title,
            start_date,
            end_date,
            check_in_start,
            check_in_end,
            session_link,
            allow_late_check_in,
            late_after_minutes,
        } = req.body;

        const sessionTopic = String(topic || title || "").trim();
        if (!sessionTopic) {
            await t.rollback();
            return res.status(400).json({
                success: false,
                message: "Session topic is required.",
            });
        }
        const sessionPresenter = String(presenter || "").trim();
        if (!sessionPresenter) {
            await t.rollback();
            return res.status(400).json({
                success: false,
                message: "Presenter is required.",
            });
        }

        // Validate event exists
        const event = await Event.findByPk(event_id, { transaction: t });
        if (!event) {
            await t.rollback();
            return res.status(404).json({
                success: false,
                message: "Event not found",
            });
        }

        // Validate dates
        const start = parseScheduleDate(start_date);
        let end = parseScheduleDate(end_date);

        if (!start || !end) {
            await t.rollback();
            return res.status(400).json({
                success: false,
                message: "Start date and end date must be valid.",
            });
        }

        if (start >= end) {
            await t.rollback();
            return res.status(400).json({
                success: false,
                message: "Start date must be before end date",
            });
        }

        if (!isValidScheduleWindow(start, end)) {
            await t.rollback();
            return res.status(400).json({
                success: false,
                message:
                    "Session must stay within the same calendar day and cannot exceed 24 hours (whichever ends first).",
            });
        }

        await assertNoScheduleOverlap(event_id, start, end, null, t);

        const now = new Date();
        const initialStatus = resolveScheduleStatus(start, end, now);

        const schedule = await EventSchedule.create(
            {
                schedule_id: uuidv4(),
                event_id,
                topic: sessionTopic,
                presenter: sessionPresenter,
                title: sessionTopic,
                start_date: start,
                end_date: end,
                check_in_start: check_in_start ? parseScheduleDate(check_in_start) : start,
                check_in_end: check_in_end ? parseScheduleDate(check_in_end) : end,
                session_link,
                status: initialStatus,
                allow_late_check_in: allow_late_check_in ?? true,
                late_after_minutes: late_after_minutes || 15,
                publication_status: "PUBLISHED",
                published_at: new Date(),
                published_by: req.user?.user_id || null,
                created_at: new Date(),
                updated_at: new Date(),
            },
            { transaction: t }
        );

        await t.commit();

        let broadcastSummary = null;
        try {
            broadcastSummary = await autoRegisterAndBroadcastForSchedule(
                schedule.schedule_id,
                event.structure_id
            );
        } catch (broadcastError) {
            console.error("Error auto-broadcasting schedule invitations:", broadcastError);
        }

        return res.status(201).json({
            success: true,
            message: broadcastSummary
                ? `Event schedule created. Invitations are being sent to ${broadcastSummary.registered_count} user(s) in this sector and its sub-structures.`
                : "Event schedule created successfully",
            data: schedule,
            broadcast: broadcastSummary,
        });
    } catch (error) {
        if (!t.finished) await t.rollback();
        if (error.status === 409) {
            return res.status(409).json({ success: false, message: error.message });
        }
        console.error("Error creating schedule:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to create schedule",
            error: error.message,
        });
    }
};

// Get all schedules with filters
const getSchedules = async (req, res) => {
    try {
        const { event_id, status, session_link, from_date, to_date, search } = req.query;
        const { page, limit, offset } = parsePagination(req.query);
        let whereClause = {};

        if (event_id) whereClause.event_id = event_id;
        if (status) whereClause.status = status;
        if (session_link) whereClause.session_link = { [Op.iLike]: `%${session_link}%` };

        if (from_date) {
            const parsed = parseUtcIso(from_date);
            if (!parsed) {
                return res.status(400).json({
                    success: false,
                    message: "from_date must be ISO-8601 UTC.",
                });
            }
            whereClause.start_date = { [Op.gte]: parsed };
        }
        if (to_date) {
            const parsed = parseUtcIso(to_date);
            if (!parsed) {
                return res.status(400).json({
                    success: false,
                    message: "to_date must be ISO-8601 UTC.",
                });
            }
            whereClause.end_date = { ...whereClause.end_date, [Op.lte]: parsed };
        }

        const searchCond = buildSearchCondition(
            search,
            ["topic", "title", "presenter", "session_link"],
            Op
        );
        whereClause = mergeWhere(whereClause, searchCond);

        const { count, rows: schedules } = await EventSchedule.findAndCountAll({
            where: whereClause,
            include: [
                {
                    model: Event,
                    as: "event",
                    attributes: ["event_id", "title", "description"],
                },
            ],
            order: [["start_date", "ASC"]],
            limit,
            offset,
            distinct: true,
        });

        return res.status(200).json({
            success: true,
            message: "Schedules fetched successfully",
            data: schedules,
            meta: buildMeta(count, page, limit),
        });
    } catch (error) {
        console.error("Error fetching schedules:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch schedules",
            error: error.message,
        });
    }
};

// Get schedule by ID
const getScheduleById = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isUuid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid schedule ID format",
            });
        }

        const schedule = await EventSchedule.findByPk(id, {
            include: [
                {
                    model: Event,
                    as: "event",
                },
                {
                    model: User,
                    as: "attendees",
                    through: { attributes: [] },
                    attributes: ["user_id", "full_name", "email", "phone_number"],
                },
            ],
        });

        if (!schedule) {
            return res.status(404).json({
                success: false,
                message: "Schedule not found",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Schedule fetched successfully",
            data: schedule,
        });
    } catch (error) {
        console.error("Error fetching schedule:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch schedule",
            error: error.message,
        });
    }
};

// Update schedule
const updateSchedule = async (req, res) => {
    const t = await sequelize.transaction();
    try {
        const { id } = req.params;
        const {
            topic,
            presenter,
            title,
            start_date,
            end_date,
            check_in_start,
            check_in_end,
            session_link,
            status,
            allow_late_check_in,
            late_after_minutes,
        } = req.body;

        if (!isUuid(id)) {
            await t.rollback();
            return res.status(400).json({
                success: false,
                message: "Invalid schedule ID format",
            });
        }

        const schedule = await EventSchedule.findByPk(id, { transaction: t });
        if (!schedule) {
            await t.rollback();
            return res.status(404).json({
                success: false,
                message: "Schedule not found",
            });
        }

        // Validate dates if provided
        const nextStart = start_date
            ? parseScheduleDate(start_date)
            : parseScheduleDate(schedule.start_date);
        const nextEnd = end_date
            ? parseScheduleDate(end_date)
            : parseScheduleDate(schedule.end_date);

        if (!nextStart || !nextEnd) {
            await t.rollback();
            return res.status(400).json({
                success: false,
                message: "Start date and end date must be valid.",
            });
        }

        if (nextStart >= nextEnd) {
            await t.rollback();
            return res.status(400).json({
                success: false,
                message: "Start date must be before end date",
            });
        }

        if (!isValidScheduleWindow(nextStart, nextEnd)) {
            await t.rollback();
            return res.status(400).json({
                success: false,
                message:
                    "Session must stay within the same calendar day and cannot exceed 24 hours (whichever ends first).",
            });
        }

        await assertNoScheduleOverlap(
            schedule.event_id,
            nextStart,
            nextEnd,
            schedule.schedule_id,
            t
        );

        // Recalculate status from dates unless cancelled; COMPLETED stays until dates change.
        let updatedStatus;
        if (schedule.status === "CANCELLED") {
            updatedStatus = "CANCELLED";
        } else if (
            schedule.status === "COMPLETED" &&
            !start_date &&
            !end_date
        ) {
            updatedStatus = "COMPLETED";
        } else {
            updatedStatus = resolveScheduleStatus(nextStart, nextEnd);
        }

        await schedule.update(
            {
                ...(topic !== undefined
                    ? { topic: String(topic).trim(), title: String(topic).trim() }
                    : title !== undefined
                      ? { title, topic: String(title).trim() }
                      : {}),
                ...(presenter !== undefined
                    ? { presenter: String(presenter).trim() }
                    : {}),
                start_date: nextStart,
                end_date: nextEnd,
                check_in_start: check_in_start
                    ? parseScheduleDate(check_in_start)
                    : schedule.check_in_start,
                check_in_end: check_in_end
                    ? parseScheduleDate(check_in_end)
                    : schedule.check_in_end,
                session_link: session_link ?? schedule.session_link,
                status: updatedStatus,
                allow_late_check_in: allow_late_check_in ?? schedule.allow_late_check_in,
                late_after_minutes: late_after_minutes ?? schedule.late_after_minutes,
                updated_at: new Date(),
            },
            { transaction: t }
        );

        await t.commit();

        return res.status(200).json({
            success: true,
            message: "Schedule updated successfully",
            data: schedule,
        });
    } catch (error) {
        if (!t.finished) await t.rollback();
        if (error.status === 409) {
            return res.status(409).json({ success: false, message: error.message });
        }
        console.error("Error updating schedule:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to update schedule",
            error: error.message,
        });
    }
};

// Delete schedule
const deleteSchedule = async (req, res) => {
    const t = await sequelize.transaction();
    try {
        const { id } = req.params;

        if (!isUuid(id)) {
            await t.rollback();
            return res.status(400).json({
                success: false,
                message: "Invalid schedule ID format",
            });
        }

        const schedule = await EventSchedule.findByPk(id, { transaction: t });
        if (!schedule) {
            await t.rollback();
            return res.status(404).json({
                success: false,
                message: "Schedule not found",
            });
        }

        await schedule.destroy({ transaction: t });

        await t.commit();

        return res.status(200).json({
            success: true,
            message: "Schedule deleted successfully",
        });
    } catch (error) {
        if (!t.finished) await t.rollback();
        console.error("Error deleting schedule:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to delete schedule",
            error: error.message,
        });
    }
};

// Update schedule status automatically
const updateScheduleStatus = async (req, res) => {
    const t = await sequelize.transaction();
    try {
        const { id } = req.params;
        const { status } = req.body;

        if (!isUuid(id)) {
            await t.rollback();
            return res.status(400).json({
                success: false,
                message: "Invalid schedule ID format",
            });
        }

        const validStatuses = ["UPCOMING", "ONGOING", "COMPLETED", "CANCELLED"];
        if (!validStatuses.includes(status)) {
            await t.rollback();
            return res.status(400).json({
                success: false,
                message: "Invalid status value",
            });
        }

        const schedule = await EventSchedule.findByPk(id, { transaction: t });
        if (!schedule) {
            await t.rollback();
            return res.status(404).json({
                success: false,
                message: "Schedule not found",
            });
        }

        if (
            (status === "COMPLETED" || status === "CANCELLED") &&
            req.user?.permissions &&
            !req.user.permissions.includes("event_schedules:update_status")
        ) {
            await t.rollback();
            return res.status(403).json({
                success: false,
                message: "You do not have permission to update schedule status.",
            });
        }

        await schedule.update(
            { status, updated_at: new Date() },
            { transaction: t }
        );

        await t.commit();

        await syncSessionClosureStatus(schedule.schedule_id);

        return res.status(200).json({
            success: true,
            message: "Schedule status updated successfully",
            data: schedule,
        });
    } catch (error) {
        if (!t.finished) await t.rollback();
        console.error("Error updating schedule status:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to update schedule status",
            error: error.message,
        });
    }
};

const updateSchedulePublication = async (req, res) => {
    try {
        const { id } = req.params;
        const { publication_status: publicationStatus } = req.body || {};

        if (!isUuid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid schedule ID format",
            });
        }

        if (!["DRAFT", "PUBLISHED"].includes(publicationStatus)) {
            return res.status(400).json({
                success: false,
                message: "publication_status must be DRAFT or PUBLISHED",
            });
        }

        const {
            publishSchedule,
            unpublishSchedule,
        } = require("../../services/schedulePublicationService");

        const schedule =
            publicationStatus === "PUBLISHED"
                ? await publishSchedule(id, req.user?.user_id)
                : await unpublishSchedule(id);

        return res.status(200).json({
            success: true,
            message:
                publicationStatus === "PUBLISHED"
                    ? "Session published to browse-events"
                    : "Session hidden from browse-events",
            data: schedule,
        });
    } catch (error) {
        const status = error.status || 500;
        return res.status(status).json({
            success: false,
            message: error.message || "Failed to update session publication",
        });
    }
};

const getFailedSmsCount = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isUuid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid schedule ID format",
            });
        }

        const { getFailedSmsParticipants } = require("../../services/scheduleParticipantService");
        const eligibleIds = await getFailedSmsParticipants(id);

        return res.status(200).json({
            success: true,
            data: { count: eligibleIds.length },
        });
    } catch (error) {
        console.error("Error getting failed SMS count:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to get failed SMS count",
            error: error.message,
        });
    }
};

const resendFailedSms = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isUuid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid schedule ID format",
            });
        }

        const { globalResendFailedSms } = require("../../services/scheduleParticipantService");
        
        const result = await globalResendFailedSms(id);

        return res.status(200).json({
            success: true,
            message: result.eligibleCount === 0 ? "No eligible messages to resend" : "Resend initiated successfully",
            data: result,
        });
    } catch (error) {
        console.error("Error initiating global resend:", error);
        
        if (error.status === 409) {
            return res.status(409).json({
                success: false,
                message: error.message,
            });
        }

        return res.status(500).json({
            success: false,
            message: "Failed to initiate global resend",
            error: error.message,
        });
    }
};

module.exports = {
    createSchedule,
    getSchedules,
    getScheduleById,
    updateSchedule,
    deleteSchedule,
    updateScheduleStatus,
    updateSchedulePublication,
    getFailedSmsCount,
    resendFailedSms,
};