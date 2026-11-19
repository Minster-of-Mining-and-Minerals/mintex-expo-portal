"use strict";
const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class CompanyEventActivity extends Model {
    static associate(models) {
      CompanyEventActivity.belongsTo(models.Event, {
        foreignKey: "event_id",
        as: "event",
      });

      CompanyEventActivity.belongsTo(models.CompanyExhibitionProfile, {
        foreignKey: "company_profile_id",
        as: "companyProfile",
      });

      CompanyEventActivity.belongsTo(models.EventDay, {
        foreignKey: "event_day_id",
        as: "day",
      });

      CompanyEventActivity.belongsTo(models.EventProgram, {
        foreignKey: "program_id",
        as: "program",
      });
    }
  }

  CompanyEventActivity.init(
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
      company_profile_id: {
        type: DataTypes.UUID,
        allowNull: false,
      },
      event_day_id: {
        type: DataTypes.UUID,
        allowNull: false,
      },
      program_id: {
        type: DataTypes.UUID,
        allowNull: true,
      },
      title: {
        type: DataTypes.STRING(255),
        allowNull: false,
      },
      activity_type: {
        type: DataTypes.STRING(100),
        allowNull: false,
        defaultValue: "PRODUCT_DEMO", // PRODUCT_DEMO, PRESENTATION, B2B_MEETING, NETWORKING_SESSION, WORKSHOP
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      start_time: {
        type: DataTypes.STRING(50),
        allowNull: false,
      },
      end_time: {
        type: DataTypes.STRING(50),
        allowNull: false,
      },
      location: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      status: {
        type: DataTypes.STRING(50),
        allowNull: false,
        defaultValue: "SCHEDULED", // SCHEDULED, CONFIRMED, COMPLETED, CANCELLED
      },
    },
    {
      sequelize,
      modelName: "CompanyEventActivity",
      tableName: "company_event_activities",
      timestamps: true,
      createdAt: "created_at",
      updatedAt: "updated_at",
      underscored: true,
    }
  );

  return CompanyEventActivity;
};

