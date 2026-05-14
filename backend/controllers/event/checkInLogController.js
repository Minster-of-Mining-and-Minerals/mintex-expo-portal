const {
    EventParticipant,
    EventSchedule,
    CheckInLog,
    User,
    sequelize
} = require("../../models");
const { v4: uuidv4, validate: isUuid } = require("uuid");
const { Op } = require("sequelize");

// Check-in participant via QR code
const checkInByQR = async (req, res) => {
    const t = await sequelize.transaction();
    try {
        const { qr_token, device_info, ip_address } = req.body;
        const scanned_by = req.user?.user_id;

        // Find participant by QR token
        const participant = await EventParticipant.findOne({
            where: { qr_token },
            include: [
                {
                    model: EventSchedule,
                    as: "schedule",
                },
            ],
            transaction: t,
        });

        if (!participant) {
            await t.rollback();

            // Log failed attempt
            await CheckInLog.create({
                log_id: uuidv4(),
                scan_type: "QR",
                scan_result: "INVALID",
                scanned_at: new Date(),
                device_info,
                ip_address,
            }, { transaction: t });

            await t.commit();

            return res.status(404).json({
                success: false,
                message: "Invalid QR code",
            });
        }

        // Check if already checked in
        if (participant.is_checked_in) {
            await t.rollback();

            await CheckInLog.create({
                log_id: uuidv4(),
                participant_id: participant.participant_id,
                scanned_by,
                scan_type: "QR",
                scan_result: "ALREADY_USED",
                scanned_at: new Date(),
                device_info,
                ip_address,
            }, { transaction: t });

            await t.commit();

            return res.status(400).json({
                success: false,
                message: "Already checked in",
            });
        }

        // Check if schedule is active for check-in
        const now = new Date();
        const schedule = participant.schedule;
        const checkInStart = new Date(schedule.check_in_start);
        const checkInEnd = new Date(schedule.check_in_end);

        if (schedule.status !== "ONGOING") {
            await t.rollback();
            return res.status(400).json({
                success: false,
                message: `Check-in is only allowed for ongoing schedules. Current status: ${schedule.status}`,
            });
        }
        
        // Calculate absolute deadline
        let checkInDeadline = checkInEnd;
        if (schedule.allow_late_check_in) {
            checkInDeadline = new Date(checkInEnd.getTime() + (schedule.late_after_minutes * 60000));
        }

        if (now < checkInStart) {
            await t.rollback();
            return res.status(400).json({
                success: false,
                message: "Check-in hasn't started yet",
            });
        }

        if (now > checkInDeadline) {
            await t.rollback();
            return res.status(400).json({
                success: false,
                message: schedule.allow_late_check_in 
                    ? "Check-in period (including late window) has ended" 
                    : "Check-in period has ended",
            });
        }

        // Determine attendance status
        let attendanceStatus = "PRESENT";
        // If it's after the normal check-in end but before the deadline, it's LATE
        // Or if it's after the event start date (if start_date is before check_in_end)
        const lateThreshold = new Date(schedule.start_date);
        
        if (now > checkInEnd || now > lateThreshold) {
            attendanceStatus = "LATE";
        }

        // Update participant
        await participant.update(
            {
                attendance_status: attendanceStatus,
                is_checked_in: true,
                checked_in_at: now,
                check_in_method: "QR",
                updated_at: new Date(),
            },
            { transaction: t }
        );

        // Log successful check-in
        const checkInLog = await CheckInLog.create({
            log_id: uuidv4(),
            participant_id: participant.participant_id,
            scanned_by,
            scan_type: "QR",
            scan_result: "SUCCESS",
            scanned_at: now,
            device_info,
            ip_address,
        }, { transaction: t });

        await t.commit();

        return res.status(200).json({
            success: true,
            message: `Check-in successful (${attendanceStatus})`,
            data: {
                participant_id: participant.participant_id,
                user: participant.user,
                schedule: schedule,
                attendance_status: attendanceStatus,
                checked_in_at: now,
                log: checkInLog,
            },
        });
    } catch (error) {
        if (!t.finished) await t.rollback();
        console.error("Error during QR check-in:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to process check-in",
            error: error.message,
        });
    }
};

// Check-in participant via manual code
const checkInByCode = async (req, res) => {
    const t = await sequelize.transaction();
    try {
        const { attendance_code, device_info, ip_address } = req.body;
        const scanned_by = req.user?.user_id;

        // Find participant by attendance code
        const participant = await EventParticipant.findOne({
            where: { attendance_code },
            include: [
                {
                    model: EventSchedule,
                    as: "schedule",
                },
                {
                    model: User,
                    as: "user",
                    attributes: ["user_id", "full_name", "email", "phone_number"],
                },
            ],
            transaction: t,
        });

        if (!participant) {
            await t.rollback();

            await CheckInLog.create({
                log_id: uuidv4(),
                scan_type: "MANUAL",
                scan_result: "INVALID",
                scanned_at: new Date(),
                device_info,
                ip_address,
            }, { transaction: t });

            await t.commit();

            return res.status(404).json({
                success: false,
                message: "Invalid attendance code",
            });
        }

        // Check if already checked in
        if (participant.is_checked_in) {
            await t.rollback();

            await CheckInLog.create({
                log_id: uuidv4(),
                participant_id: participant.participant_id,
                scanned_by,
                scan_type: "MANUAL",
                scan_result: "ALREADY_USED",
                scanned_at: new Date(),
                device_info,
                ip_address,
            }, { transaction: t });

            await t.commit();

            return res.status(400).json({
                success: false,
                message: "Already checked in",
            });
        }

        // Check schedule check-in window
        const now = new Date();
        const schedule = participant.schedule;
        const checkInStart = new Date(schedule.check_in_start);
        const checkInEnd = new Date(schedule.check_in_end);

        if (schedule.status !== "ONGOING") {
            await t.rollback();
            return res.status(400).json({
                success: false,
                message: `Check-in is only allowed for ongoing schedules. Current status: ${schedule.status}`,
            });
        }
        
        // Calculate absolute deadline
        let checkInDeadline = checkInEnd;
        if (schedule.allow_late_check_in) {
            checkInDeadline = new Date(checkInEnd.getTime() + (schedule.late_after_minutes * 60000));
        }

        if (now < checkInStart) {
            await t.rollback();
            return res.status(400).json({
                success: false,
                message: "Check-in hasn't started yet",
            });
        }

        if (now > checkInDeadline) {
            await t.rollback();
            return res.status(400).json({
                success: false,
                message: schedule.allow_late_check_in 
                    ? "Check-in period (including late window) has ended" 
                    : "Check-in period has ended",
            });
        }

        // Determine attendance status
        let attendanceStatus = "PRESENT";
        const lateThreshold = new Date(schedule.start_date);
        
        if (now > checkInEnd || now > lateThreshold) {
            attendanceStatus = "LATE";
        }

        // Update participant
        await participant.update(
            {
                attendance_status: attendanceStatus,
                is_checked_in: true,
                checked_in_at: now,
                check_in_method: "MANUAL",
                updated_at: new Date(),
            },
            { transaction: t }
        );

        // Log successful check-in
        const checkInLog = await CheckInLog.create({
            log_id: uuidv4(),
            participant_id: participant.participant_id,
            scanned_by,
            scan_type: "MANUAL",
            scan_result: "SUCCESS",
            scanned_at: now,
            device_info,
            ip_address,
        }, { transaction: t });

        await t.commit();

        return res.status(200).json({
            success: true,
            message: `Manual check-in successful (${attendanceStatus})`,
            data: {
                participant_id: participant.participant_id,
                user: participant.user,
                schedule: schedule,
                attendance_status: attendanceStatus,
                checked_in_at: now,
                log: checkInLog,
            },
        });
    } catch (error) {
        if (!t.finished) await t.rollback();
        console.error("Error during manual check-in:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to process check-in",
            error: error.message,
        });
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
            if (from_date) whereClause.scanned_at[Op.gte] = new Date(from_date);
            if (to_date) whereClause.scanned_at[Op.lte] = new Date(to_date);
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