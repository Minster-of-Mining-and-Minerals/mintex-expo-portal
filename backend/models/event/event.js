"use strict";
const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
    class Event extends Model {
        static associate(models) {
            Event.belongsTo(models.User, {
                foreignKey: "created_by",
                as: "creator",
            });

            Event.hasMany(models.EventSchedule, {
                foreignKey: "event_id",
                as: "schedules",
            });

            Event.hasMany(models.EventDay, {
                foreignKey: "event_id",
                as: "days",
            });

            Event.hasMany(models.EventVenue, {
                foreignKey: "event_id",
                as: "venues",
            });

            Event.hasMany(models.EventProgram, {
                foreignKey: "event_id",
                as: "programs",
            });

            Event.hasMany(models.ExhibitionArea, {
                foreignKey: "event_id",
                as: "exhibitionAreas",
            });

            Event.hasMany(models.ExhibitionSlot, {
                foreignKey: "event_id",
                as: "exhibitionSlots",
            });

            Event.hasMany(models.CompanyExhibitionAllocation, {
                foreignKey: "event_id",
                as: "companyAllocations",
            });

            Event.hasMany(models.CompanyExhibitionProfile, {
                foreignKey: "event_id",
                as: "companyProfiles",
            });

            Event.hasMany(models.RegistrationEventPass, {
                foreignKey: "event_id",
                as: "eventPasses",
            });

            Event.hasMany(models.EventCheckIn, {
                foreignKey: "event_id",
                as: "checkIns",
            });

            Event.hasMany(models.B2BMeeting, {
                foreignKey: "event_id",
                as: "b2bMeetings",
            });

            Event.hasMany(models.EventNotification, {
                foreignKey: "event_id",
                as: "notifications",
            });
        }
    }

    Event.init(
        {
            event_id: {
                type: DataTypes.UUID,
                defaultValue: DataTypes.UUIDV4,
                primaryKey: true,
            },

            title: {
                type: DataTypes.STRING(255),
                allowNull: false,
            },

            slug: {
                type: DataTypes.STRING(255),
                allowNull: true,
                unique: true,
            },

            edition: {
                type: DataTypes.STRING(50),
                allowNull: true,
            },

            short_description: {
                type: DataTypes.TEXT,
                allowNull: true,
            },

            description: {
                type: DataTypes.TEXT,
                allowNull: true,
            },

            banner_url: {
                type: DataTypes.STRING(1024),
                allowNull: true,
            },

            logo_url: {
                type: DataTypes.STRING(1024),
                allowNull: true,
            },

            venue: {
                type: DataTypes.STRING(255),
                allowNull: true,
            },

            location: {
                type: DataTypes.STRING(255),
                allowNull: true,
            },

            address: {
                type: DataTypes.TEXT,
                allowNull: true,
            },

            contact_email: {
                type: DataTypes.STRING(255),
                allowNull: true,
            },

            contact_phone: {
                type: DataTypes.STRING(100),
                allowNull: true,
            },

            organizer: {
                type: DataTypes.STRING(255),
                allowNull: true,
            },

            website: {
                type: DataTypes.STRING(255),
                allowNull: true,
            },

            start_date: {
                type: DataTypes.DATEONLY,
                allowNull: true,
            },

            end_date: {
                type: DataTypes.DATEONLY,
                allowNull: true,
            },

            start_time: {
                type: DataTypes.STRING(50),
                allowNull: true,
                defaultValue: "09:00",
            },

            end_time: {
                type: DataTypes.STRING(50),
                allowNull: true,
                defaultValue: "18:00",
            },

            timezone: {
                type: DataTypes.STRING(100),
                allowNull: false,
                defaultValue: "Africa/Addis_Ababa",
            },

            status: {
                type: DataTypes.STRING(50),
                allowNull: false,
                defaultValue: "PUBLISHED", // DRAFT, PUBLISHED, UNPUBLISHED, COMPLETED, CANCELLED, ARCHIVED
            },

            is_company_registration_open: {
                type: DataTypes.BOOLEAN,
                allowNull: false,
                defaultValue: true,
            },

            is_sponsorship_open: {
                type: DataTypes.BOOLEAN,
                allowNull: false,
                defaultValue: true,
            },

            is_visitor_registration_open: {
                type: DataTypes.BOOLEAN,
                allowNull: false,
                defaultValue: true,
            },
            
            is_active: {
                type: DataTypes.BOOLEAN,
                defaultValue: true,
            },

            created_by: {
                type: DataTypes.UUID,
                allowNull: false,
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
            modelName: "Event",
            tableName: "events",
            timestamps: true,
            createdAt: "created_at",
            updatedAt: "updated_at",
            underscored: true,
        }
    );

    return Event;
};
