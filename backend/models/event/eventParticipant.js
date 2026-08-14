"use strict";
const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
    class EventParticipant extends Model {
        static associate(models) {

            EventParticipant.belongsTo(models.User, {
                foreignKey: "user_id",
                as: "user",
            });

            EventParticipant.belongsTo(models.EventSchedule, {
                foreignKey: "schedule_id",
                as: "schedule",
            });

            EventParticipant.hasMany(models.CheckInLog, {
                foreignKey: "participant_id",
                as: "checkInLogs",
            });

            EventParticipant.belongsTo(models.AttendancePermissionCategory, {
                foreignKey: "absence_permission_category_id",
                as: "absencePermissionCategory",
            });

            EventParticipant.belongsTo(models.User, {
                foreignKey: "absence_permission_granted_by",
                as: "absencePermissionGranter",
            });
        }
    }

    EventParticipant.init(
        {
            participant_id: {
                type: DataTypes.UUID,
                defaultValue: DataTypes.UUIDV4,
                primaryKey: true,
            },

            user_id: {
                type: DataTypes.UUID,
                allowNull: false,
            },

            schedule_id: {
                type: DataTypes.UUID,
                allowNull: false,
            },

            attendance_code: {
                type: DataTypes.STRING(20),
                allowNull: false,
            },

            qr_token: {
                type: DataTypes.TEXT,
                allowNull: false,
                unique: true,
            },

            invitation_status: {
                type: DataTypes.ENUM(
                    "PENDING",
                    "SENT",
                    "CONFIRMED",
                    "CANCELLED"
                ),
                defaultValue: "PENDING",
            },

            attendance_status: {
                type: DataTypes.ENUM(
                    "PRESENT",
                    "ABSENT",
                    "LATE"
                ),
                defaultValue: "ABSENT",
            },

            is_checked_in: {
                type: DataTypes.BOOLEAN,
                defaultValue: false,
            },

            checked_in_at: {
                type: DataTypes.DATE,
                allowNull: true,
            },

            check_in_method: {
                type: DataTypes.ENUM(
                    "QR",
                    "MANUAL"
                ),
                allowNull: true,
            },

            absence_permission_category_id: {
                type: DataTypes.UUID,
                allowNull: true,
            },

            absence_permission_description: {
                type: DataTypes.TEXT,
                allowNull: true,
            },

            absence_permission_granted_by: {
                type: DataTypes.UUID,
                allowNull: true,
            },

            absence_permission_granted_at: {
                type: DataTypes.DATE,
                allowNull: true,
            },

            created_at: {
                type: DataTypes.DATE,
                defaultValue: DataTypes.NOW,
            },

            updated_at: {
                type: DataTypes.DATE,
                defaultValue: DataTypes.NOW,
            },
        },
        {
            sequelize,
            modelName: "EventParticipant",
            tableName: "event_participants",
            timestamps: true,
            createdAt: "created_at",
            updatedAt: "updated_at",
            underscored: true,

            indexes: [
                {
                    unique: true,
                    fields: ["user_id", "schedule_id"],
                },
                {
                    unique: true,
                    name: "unique_schedule_attendance_code",
                    fields: ["schedule_id", "attendance_code"],
                },
            ],
        }
    );

    return EventParticipant;
};
