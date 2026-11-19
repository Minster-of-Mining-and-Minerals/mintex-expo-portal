"use strict";
const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class EventNotification extends Model {
    static associate(models) {
      EventNotification.belongsTo(models.Event, {
        foreignKey: "event_id",
        as: "event",
      });

      EventNotification.belongsTo(models.User, {
        foreignKey: "recipient_user_id",
        as: "recipientUser",
      });
    }
  }

  EventNotification.init(
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      event_id: {
        type: DataTypes.UUID,
        allowNull: true,
      },
      recipient_user_id: {
        type: DataTypes.UUID,
        allowNull: true,
      },
      recipient_email: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      recipient_phone: {
        type: DataTypes.STRING(50),
        allowNull: true,
      },
      title: {
        type: DataTypes.STRING(255),
        allowNull: false,
      },
      message: {
        type: DataTypes.TEXT,
        allowNull: false,
      },
      type: {
        type: DataTypes.STRING(50),
        allowNull: false,
        defaultValue: "ANNOUNCEMENT", // REGISTRATION, SPONSORSHIP, EXHIBITION_SLOT, B2B_MEETING, SCHEDULE_CHANGE, ANNOUNCEMENT, SESSION_REMINDER
      },
      priority: {
        type: DataTypes.STRING(20),
        allowNull: false,
        defaultValue: "NORMAL", // LOW, NORMAL, HIGH, URGENT
      },
      channel: {
        type: DataTypes.STRING(20),
        allowNull: false,
        defaultValue: "IN_APP", // IN_APP, EMAIL, SMS, PUSH
      },
      reference_id: {
        type: DataTypes.STRING(100),
        allowNull: true,
      },
      reference_type: {
        type: DataTypes.STRING(50),
        allowNull: true,
      },
      is_read: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      read_at: {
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
      modelName: "EventNotification",
      tableName: "event_notifications",
      timestamps: true,
      createdAt: "created_at",
      updatedAt: "updated_at",
      underscored: true,
    }
  );

  return EventNotification;
};

