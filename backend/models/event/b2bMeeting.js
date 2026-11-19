"use strict";
const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class B2BMeeting extends Model {
    static associate(models) {
      B2BMeeting.belongsTo(models.Event, {
        foreignKey: "event_id",
        as: "event",
      });

      B2BMeeting.belongsTo(models.Registration, {
        foreignKey: "requester_registration_id",
        as: "requesterRegistration",
      });

      B2BMeeting.belongsTo(models.Registration, {
        foreignKey: "target_registration_id",
        as: "targetRegistration",
      });

      B2BMeeting.belongsTo(models.EventVenue, {
        foreignKey: "venue_id",
        as: "venue",
      });

      B2BMeeting.belongsTo(models.ExhibitionSlot, {
        foreignKey: "slot_id",
        as: "slot",
      });
    }
  }

  B2BMeeting.init(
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
      requester_registration_id: {
        type: DataTypes.UUID,
        allowNull: false,
      },
      requester_company_name: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      requester_contact_name: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      requester_email: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      target_registration_id: {
        type: DataTypes.UUID,
        allowNull: false,
      },
      target_company_name: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      target_contact_name: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      target_email: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      title: {
        type: DataTypes.STRING(255),
        allowNull: false,
      },
      purpose: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      status: {
        type: DataTypes.STRING(50),
        allowNull: false,
        defaultValue: "PENDING", // PENDING, ACCEPTED, REJECTED, RESCHEDULED, CANCELLED, COMPLETED
      },
      meeting_date: {
        type: DataTypes.DATEONLY,
        allowNull: true,
      },
      start_time: {
        type: DataTypes.STRING(20),
        allowNull: true,
      },
      end_time: {
        type: DataTypes.STRING(20),
        allowNull: true,
      },
      duration_minutes: {
        type: DataTypes.INTEGER,
        defaultValue: 30,
      },
      location_type: {
        type: DataTypes.STRING(50),
        allowNull: false,
        defaultValue: "BOOTH", // BOOTH, MEETING_ROOM, BUSINESS_HALL, VIRTUAL
      },
      location_details: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      venue_id: {
        type: DataTypes.UUID,
        allowNull: true,
      },
      slot_id: {
        type: DataTypes.UUID,
        allowNull: true,
      },
      response_notes: {
        type: DataTypes.TEXT,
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
      modelName: "B2BMeeting",
      tableName: "b2b_meetings",
      timestamps: true,
      createdAt: "created_at",
      updatedAt: "updated_at",
      underscored: true,
    }
  );

  return B2BMeeting;
};

