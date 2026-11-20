"use strict";
const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class EventFeedback extends Model {
    static associate(models) {
      EventFeedback.belongsTo(models.Event, {
        foreignKey: "event_id",
        as: "event",
      });

      EventFeedback.belongsTo(models.EventProgram, {
        foreignKey: "session_id",
        as: "session",
      });

      EventFeedback.belongsTo(models.Registration, {
        foreignKey: "registration_id",
        as: "registration",
      });
    }
  }

  EventFeedback.init(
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
      feedback_type: {
        type: DataTypes.STRING(50),
        allowNull: false,
        defaultValue: "ATTENDEE", // ATTENDEE, SESSION, EXHIBITOR, SPONSOR
      },
      session_id: {
        type: DataTypes.UUID,
        allowNull: true,
      },
      registration_id: {
        type: DataTypes.UUID,
        allowNull: true,
      },
      rating_overall: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 5,
      },
      rating_registration: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      rating_venue: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      rating_organization: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      rating_content: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      rating_networking: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      comments: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      suggestions: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      submitted_by_name: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      submitted_by_email: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      ip_address: {
        type: DataTypes.STRING(100),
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
      modelName: "EventFeedback",
      tableName: "event_feedbacks",
      timestamps: true,
      createdAt: "created_at",
      updatedAt: "updated_at",
      underscored: true,
    }
  );

  return EventFeedback;
};
