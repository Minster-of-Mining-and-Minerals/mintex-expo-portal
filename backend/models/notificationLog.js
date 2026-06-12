"use strict";

const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class NotificationLog extends Model {
    static associate(models) {
      NotificationLog.belongsTo(models.User, {
        foreignKey: "created_by",
        as: "creator",
      });
    }
  }

  NotificationLog.init(
    {
      log_id: {
        type: DataTypes.UUID,
        primaryKey: true,
        allowNull: false,
      },
      channel: {
        type: DataTypes.STRING(16),
        allowNull: false,
      },
      provider: {
        type: DataTypes.STRING(32),
        allowNull: false,
      },
      recipient: {
        type: DataTypes.STRING(255),
        allowNull: false,
      },
      subject: {
        type: DataTypes.STRING(500),
        allowNull: true,
      },
      message: {
        type: DataTypes.TEXT,
        allowNull: false,
      },
      status: {
        type: DataTypes.STRING(20),
        allowNull: false,
        defaultValue: "PENDING",
      },
      response: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      request_payload: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      response_payload: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      error: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      notification_type: {
        type: DataTypes.STRING(64),
        allowNull: true,
      },
      created_by: {
        type: DataTypes.UUID,
        allowNull: true,
      },
      sent_at: {
        type: DataTypes.DATE,
        allowNull: true,
      },
    },
    {
      sequelize,
      modelName: "NotificationLog",
      tableName: "notification_logs",
      timestamps: true,
      createdAt: "created_at",
      updatedAt: "updated_at",
    }
  );

  return NotificationLog;
};
