"use strict";
const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
    class EventAttendance extends Model {
        static associate(models) {
            EventAttendance.belongsTo(models.User, {
                foreignKey: "user_id",
                as: "user",
            });

            EventAttendance.belongsTo(models.EventSchedule, {
                foreignKey: "schedule_id",
                as: "schedule",
            });
        }
    }

    EventAttendance.init(
        {
            attendance_id: {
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

            attendance_status: {
                type: DataTypes.ENUM(
                    "PRESENT",
                    "ABSENT",
                    "LATE"
                ),
                defaultValue: "ABSENT",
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
            modelName: "EventAttendance",
            tableName: "event_attendances",
            timestamps: true,
            createdAt: "created_at",
            updatedAt: "updated_at",
            underscored: true,
        }
    );

    return EventAttendance;
};