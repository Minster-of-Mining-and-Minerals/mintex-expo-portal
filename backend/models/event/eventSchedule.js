"use strict";
const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
    class EventSchedule extends Model {
        static associate(models) {

            EventSchedule.belongsTo(models.Event, {
                foreignKey: "event_id",
                as: "event",
            });

            EventSchedule.belongsToMany(models.User, {
                through: models.EventParticipant,
                foreignKey: "schedule_id",
                otherKey: "user_id",
                as: "attendees",
            });

            EventSchedule.hasMany(models.EventParticipant, {
                foreignKey: "schedule_id",
                as: "participants",
            });

            EventSchedule.hasMany(models.EventClosureMedia, {
                foreignKey: "schedule_id",
                as: "closureMedia",
            });

            EventSchedule.belongsTo(models.Attachment, {
                foreignKey: "recording_attachment_id",
                as: "recordingAttachment",
            });

            EventSchedule.belongsTo(models.User, {
                foreignKey: "closed_by",
                as: "closedByUser",
            });

            EventSchedule.belongsTo(models.User, {
                foreignKey: "published_by",
                as: "publishedByUser",
            });
        }
    }

    EventSchedule.init(
        {
            schedule_id: {
                type: DataTypes.UUID,
                defaultValue: DataTypes.UUIDV4,
                primaryKey: true,
            },

            event_id: {
                type: DataTypes.UUID,
                allowNull: false,
            },

            title: {
                type: DataTypes.STRING(255),
                allowNull: true,
            },

            topic: {
                type: DataTypes.STRING(255),
                allowNull: false,
                defaultValue: "General Session",
            },

            presenter: {
                type: DataTypes.STRING(255),
                allowNull: false,
            },

            start_date: {
                type: DataTypes.DATE,
                allowNull: false,
            },

            end_date: {
                type: DataTypes.DATE,
                allowNull: false,
            },

            check_in_start: {
                type: DataTypes.DATE,
                allowNull: true,
            },

            check_in_end: {
                type: DataTypes.DATE,
                allowNull: true,
            },

            session_link: {
                type: DataTypes.STRING(255),
                allowNull: true,
            },

            status: {
                type: DataTypes.ENUM(
                    "UPCOMING",
                    "ONGOING",
                    "COMPLETED",
                    "CANCELLED"
                ),
                defaultValue: "UPCOMING",
            },

            closure_status: {
                type: DataTypes.ENUM(
                    "NOT_APPLICABLE",
                    "PENDING_CLOSURE",
                    "CLOSED"
                ),
                allowNull: false,
                defaultValue: "NOT_APPLICABLE",
            },

            closed_at: {
                type: DataTypes.DATE,
                allowNull: true,
            },

            closed_by: {
                type: DataTypes.UUID,
                allowNull: true,
            },

            recording_attachment_id: {
                type: DataTypes.UUID,
                allowNull: true,
            },

            allow_late_check_in: {
                type: DataTypes.BOOLEAN,
                defaultValue: true,
            },

            late_after_minutes: {
                type: DataTypes.INTEGER,
                defaultValue: 15,
            },

            submitter_name: {
                type: DataTypes.STRING(255),
                allowNull: true,
            },

            registration_source: {
                type: DataTypes.STRING(32),
                allowNull: false,
                defaultValue: "STAFF",
            },

            publication_status: {
                type: DataTypes.STRING(16),
                allowNull: false,
                defaultValue: "PUBLISHED",
            },

            published_at: {
                type: DataTypes.DATE,
                allowNull: true,
            },

            published_by: {
                type: DataTypes.UUID,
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
            modelName: "EventSchedule",
            tableName: "event_schedules",
            timestamps: true,
            createdAt: "created_at",
            updatedAt: "updated_at",
            underscored: true,
        }
    );

    return EventSchedule;
};