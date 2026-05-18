"use strict";
const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
    class Event extends Model {
        static associate(models) {

            Event.belongsTo(models.User, {
                foreignKey: "created_by",
                as: "creator",
            });

            Event.belongsTo(models.Structure, {
                foreignKey: "structure_id",
                as: "structure",
            });

            Event.hasMany(models.EventSchedule, {
                foreignKey: "event_id",
                as: "schedules",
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

            structure_id: {
                type: DataTypes.UUID,
                allowNull: false,
            },

            title: {
                type: DataTypes.STRING(255),
                allowNull: false,
            },

            description: {
                type: DataTypes.TEXT,
                allowNull: true,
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