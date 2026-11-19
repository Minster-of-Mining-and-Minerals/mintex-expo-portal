"use strict";
const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class EventDay extends Model {
    static associate(models) {
      EventDay.belongsTo(models.Event, {
        foreignKey: "event_id",
        as: "event",
      });

      EventDay.hasMany(models.EventProgram, {
        foreignKey: "event_day_id",
        as: "programs",
      });

      EventDay.hasMany(models.CompanyEventActivity, {
        foreignKey: "event_day_id",
        as: "companyActivities",
      });
    }
  }

  EventDay.init(
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      event_id: {
        type: DataTypes.UUID,
        allowNull: false,
      },
      day_number: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      date: {
        type: DataTypes.DATEONLY,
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
      theme: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      is_active: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
    },
    {
      sequelize,
      modelName: "EventDay",
      tableName: "event_days",
      timestamps: true,
      createdAt: "created_at",
      updatedAt: "updated_at",
      underscored: true,
    }
  );

  return EventDay;
};

