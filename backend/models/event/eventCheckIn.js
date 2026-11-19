"use strict";
const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class EventCheckIn extends Model {
    static associate(models) {
      EventCheckIn.belongsTo(models.Event, {
        foreignKey: "event_id",
        as: "event",
      });

      EventCheckIn.belongsTo(models.RegistrationEventPass, {
        foreignKey: "pass_id",
        as: "pass",
      });

      EventCheckIn.belongsTo(models.Registration, {
        foreignKey: "registration_id",
        as: "registration",
      });

      EventCheckIn.belongsTo(models.User, {
        foreignKey: "scanned_by",
        as: "scanner",
      });
    }
  }

  EventCheckIn.init(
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
      pass_id: {
        type: DataTypes.UUID,
        allowNull: true,
      },
      registration_id: {
        type: DataTypes.UUID,
        allowNull: true,
      },
      scanned_by: {
        type: DataTypes.UUID,
        allowNull: true,
      },
      entrance_name: {
        type: DataTypes.STRING(100),
        allowNull: false,
        defaultValue: "Main Entrance",
      },
      scan_method: {
        type: DataTypes.STRING(50),
        allowNull: false,
        defaultValue: "QR", // QR, MANUAL
      },
      check_in_type: {
        type: DataTypes.STRING(50),
        allowNull: false,
        defaultValue: "CHECK_IN", // CHECK_IN, CHECK_OUT
      },
      check_in_time: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW,
      },
      notes: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      device_info: {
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
      modelName: "EventCheckIn",
      tableName: "event_check_ins",
      timestamps: true,
      createdAt: "created_at",
      updatedAt: "updated_at",
      underscored: true,
    }
  );

  return EventCheckIn;
};

