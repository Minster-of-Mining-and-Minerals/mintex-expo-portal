const { EventAttendance, EventSchedule, User, sequelize } = require("../../models");
const { v4: uuidv4, validate: isUuid } = require("uuid");
const { Op } = require("sequelize");

// Note: This controller is for the EventAttendance model
// For the new structure with EventParticipant, use eventParticipantController and eventCheckInController

// Create attendance record
const createAttendance = async (req, res) => {
    const t = await sequelize.transaction();
    try {
        const { user_id, schedule_id, attendance_status } = req.body;

        const existing = await EventAttendance.findOne({
            where: { user_id, schedule_id },
            transaction: t,
        });

        if (existing) {
            await t.rollback();
            return res.status(400).json({
                success: false,
                message: "Attendance record already exists",
            });
        }

        const attendance = await EventAttendance.create(
            {
                attendance_id: uuidv4(),
                user_id,
                schedule_id,
                attendance_status: attendance_status || "ABSENT",
                created_at: new Date(),
                updated_at: new Date(),
            },
            { transaction: t }
        );

        await t.commit();

        return res.status(201).json({
            success: true,
            message: "Attendance record created",
            data: attendance,
        });
    } catch (error) {
        if (!t.finished) await t.rollback();
        console.error("Error creating attendance:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to create attendance",
            error: error.message,
        });
    }
};

// Get attendance by schedule
const getScheduleAttendance = async (req, res) => {
    try {
        const { schedule_id } = req.params;

        const attendance = await EventAttendance.findAll({
            where: { schedule_id },
            include: [
                {
                    model: User,
                    as: "user",
                    attributes: ["user_id", "full_name", "email", "phone_number"],
                },
                {
                    model: EventSchedule,
                    as: "schedule",
                },
            ],
            order: [["created_at", "DESC"]],
        });

        return res.status(200).json({
            success: true,
            message: "Attendance records fetched",
            data: attendance,
        });
    } catch (error) {
        console.error("Error fetching attendance:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch attendance",
            error: error.message,
        });
    }
};

// Update attendance status
const updateAttendance = async (req, res) => {
    const t = await sequelize.transaction();
    try {
        const { id } = req.params;
        const { attendance_status, checked_in_at, check_in_method } = req.body;

        const attendance = await EventAttendance.findByPk(id, { transaction: t });
        if (!attendance) {
            await t.rollback();
            return res.status(404).json({
                success: false,
                message: "Attendance record not found",
            });
        }

        await attendance.update(
            {
                attendance_status: attendance_status ?? attendance.attendance_status,
                checked_in_at: checked_in_at ?? attendance.checked_in_at,
                check_in_method: check_in_method ?? attendance.check_in_method,
                updated_at: new Date(),
            },
            { transaction: t }
        );

        await t.commit();

        return res.status(200).json({
            success: true,
            message: "Attendance updated",
            data: attendance,
        });
    } catch (error) {
        if (!t.finished) await t.rollback();
        console.error("Error updating attendance:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to update attendance",
            error: error.message,
        });
    }
};

module.exports = {
    createAttendance,
    getScheduleAttendance,
    updateAttendance,
};