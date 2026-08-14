const {
    CheckInLog,
    EventParticipant,
    EventSchedule,
    User,
} = require("../../models");
const { v4: uuidv4, validate: isUuid } = require("uuid");
const { Op } = require("sequelize");
const {
    checkInByCode: checkInByCodeService,
    checkInByQr: checkInByQrService,
    CheckInError,
} = require("../../services/checkInService");
const { parseFilterDateStart, parseFilterDateEnd } = require("../../utils/datetime");

function mapWebScanner(user) {
    return {
        user_id: user.user_id,
        apk_role: user.apk_role ?? null,
        structure_id: user.structure_id ?? null,
    };
}

function sendCheckInError(res, error) {
    if (error instanceof CheckInError) {
        return res.status(error.status).json({
            success: false,
            message: error.message,
            code: error.code,
            ...error.extra,
        });
    }
    console.error("Check-in error:", error);
    return res.status(500).json({
        success: false,
        message: "Failed to process check-in",
        error: error.message,
    });
}

const checkInByQR = async (req, res) => {
    try {
        const { qr_token, device_info, ip_address } = req.body;
        const result = await checkInByQrService({
            qr_token,
            scanned_by: req.user.user_id,
            scanner: mapWebScanner(req.user),
            device_info,
            ip_address,
        });

        return res.status(200).json({
            success: true,
            message: `Check-in successful (${result.attendanceStatus})`,
            data: {
                participant_id: result.participant.participant_id,
                user: result.participant.user,
                schedule: result.schedule,
                attendance_status: result.attendanceStatus,
                checked_in_at: result.checkedInAt,
                log: result.checkInLog,
            },
        });
    } catch (error) {
        return sendCheckInError(res, error);
    }
};

const checkInByCode = async (req, res) => {
    try {
        const { attendance_code, schedule_id, device_info, ip_address } = req.body;
        const result = await checkInByCodeService({
            attendance_code,
            schedule_id,
            scanned_by: req.user.user_id,
            scanner: mapWebScanner(req.user),
            device_info,
            ip_address,
        });

        return res.status(200).json({
            success: true,
            message: `Manual check-in successful (${result.attendanceStatus})`,
            data: {
                participant_id: result.participant.participant_id,
                user: result.participant.user,
                schedule: result.schedule,
                attendance_status: result.attendanceStatus,
                checked_in_at: result.checkedInAt,
                log: result.checkInLog,
            },
        });
    } catch (error) {
        return sendCheckInError(res, error);
    }
};

// Get check-in logs for a schedule
const getScheduleCheckInLogs = async (req, res) => {
    try {
        const { schedule_id } = req.params;
        const { from_date, to_date, scan_result } = req.query;

        if (!isUuid(schedule_id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid schedule ID format",
            });
        }

        // First get all participants for this schedule
        const participants = await EventParticipant.findAll({
            where: { schedule_id },
            attributes: ["participant_id"],
        });

        const participantIds = participants.map(p => p.participant_id);

        const whereClause = { participant_id: participantIds };

        if (from_date || to_date) {
            whereClause.scanned_at = {};
            if (from_date) {
                const start = parseFilterDateStart(from_date);
                if (start) whereClause.scanned_at[Op.gte] = start;
            }
            if (to_date) {
                const end = parseFilterDateEnd(to_date);
                if (end) whereClause.scanned_at[Op.lte] = end;
            }
        }

        if (scan_result) whereClause.scan_result = scan_result;

        const logs = await CheckInLog.findAll({
            where: whereClause,
            include: [
                {
                    model: EventParticipant,
                    as: "participant",
                    include: [
                        {
                            model: User,
                            as: "user",
                            attributes: ["user_id", "full_name", "email", "phone_number"],
                        },
                    ],
                },
                {
                    model: User,
                    as: "agent",
                    attributes: ["user_id", "full_name", "email"],
                },
            ],
            order: [["scanned_at", "DESC"]],
        });

        return res.status(200).json({
            success: true,
            message: "Check-in logs fetched successfully",
            data: logs,
        });
    } catch (error) {
        console.error("Error fetching check-in logs:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch check-in logs",
            error: error.message,
        });
    }
};

// Get participant check-in status
const getParticipantCheckInStatus = async (req, res) => {
    try {
        const { user_id, schedule_id } = req.params;

        if (!isUuid(user_id) || !isUuid(schedule_id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid user ID or schedule ID format",
            });
        }

        const participant = await EventParticipant.findOne({
            where: {
                user_id,
                schedule_id,
            },
            include: [
                {
                    model: EventSchedule,
                    as: "schedule",
                },
                {
                    model: User,
                    as: "user",
                    attributes: ["user_id", "full_name", "email"],
                },
            ],
        });

        if (!participant) {
            return res.status(404).json({
                success: false,
                message: "Participant not found for this schedule",
            });
        }

        const checkInLogs = await CheckInLog.findAll({
            where: { participant_id: participant.participant_id },
            order: [["scanned_at", "DESC"]],
        });

        return res.status(200).json({
            success: true,
            message: "Check-in status fetched successfully",
            data: {
                participant,
                is_checked_in: participant.is_checked_in,
                attendance_status: participant.attendance_status,
                checked_in_at: participant.checked_in_at,
                check_in_method: participant.check_in_method,
                logs: checkInLogs,
            },
        });
    } catch (error) {
        console.error("Error fetching check-in status:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch check-in status",
            error: error.message,
        });
    }
};

// Get check-in statistics for a schedule
const getCheckInStatistics = async (req, res) => {
    try {
        const { schedule_id } = req.params;

        if (!isUuid(schedule_id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid schedule ID format",
            });
        }

        const participants = await EventParticipant.findAll({
            where: { schedule_id },
        });

        const totalRegistered = participants.length;
        const checkedIn = participants.filter(p => p.is_checked_in).length;
        const present = participants.filter(p => p.attendance_status === "PRESENT").length;
        const late = participants.filter(p => p.attendance_status === "LATE").length;
        const absent = participants.filter(p => !p.is_checked_in).length;

        const qrCheckIns = participants.filter(p => p.check_in_method === "QR").length;
        const manualCheckIns = participants.filter(p => p.check_in_method === "MANUAL").length;

        const logs = await CheckInLog.findAll({
            where: { participant_id: participants.map(p => p.participant_id) },
        });

        const failedAttempts = logs.filter(l => l.scan_result !== "SUCCESS").length;

        return res.status(200).json({
            success: true,
            message: "Check-in statistics fetched successfully",
            data: {
                total_registered: totalRegistered,
                checked_in: checkedIn,
                attendance_rate: ((checkedIn / totalRegistered) * 100).toFixed(2) + "%",
                present,
                late,
                absent,
                check_in_methods: {
                    qr: qrCheckIns,
                    manual: manualCheckIns,
                },
                security: {
                    failed_attempts: failedAttempts,
                    total_scans: logs.length,
                },
            },
        });
    } catch (error) {
        console.error("Error fetching check-in statistics:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch statistics",
            error: error.message,
        });
    }
};

module.exports = {
    checkInByQR,
    checkInByCode,
    getScheduleCheckInLogs,
    getParticipantCheckInStatus,
    getCheckInStatistics,
};
