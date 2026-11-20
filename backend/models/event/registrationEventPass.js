"use strict";
const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class RegistrationEventPass extends Model {
    static associate(models) {
      RegistrationEventPass.belongsTo(models.Registration, {
        foreignKey: "registration_id",
        as: "registration",
      });

      RegistrationEventPass.belongsTo(models.Event, {
        foreignKey: "event_id",
        as: "event",
      });

      RegistrationEventPass.hasMany(models.EventCheckIn, {
        foreignKey: "pass_id",
        as: "checkIns",
      });
    }
  }

  RegistrationEventPass.init(
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      registration_id: {
        type: DataTypes.UUID,
        allowNull: false,
      },
      event_id: {
        type: DataTypes.UUID,
        allowNull: false,
      },
      participant_category: {
        type: DataTypes.STRING(50),
        allowNull: false,
        defaultValue: "VISITOR", // VISITOR, EXHIBITOR, SPEAKER, SPONSOR, VIP, DELEGATE, STAFF
      },
      qr_token: {
        type: DataTypes.STRING(100),
        allowNull: false,
        unique: true,
      },
      qr_token_hash: {
        type: DataTypes.STRING(64),
        allowNull: true,
      },
      badge_reference: {
        type: DataTypes.STRING(50),
        allowNull: false,
        unique: true,
      },
      access_level: {
        type: DataTypes.STRING(50),
        allowNull: false,
        defaultValue: "STANDARD",
      },
      status: {
        type: DataTypes.STRING(50),
        allowNull: false,
        defaultValue: "ACTIVE", // ACTIVE, SUSPENDED, REVOKED
      },
      issued_at: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW,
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
      modelName: "RegistrationEventPass",
      tableName: "registration_event_passes",
      timestamps: true,
      createdAt: "created_at",
      updatedAt: "updated_at",
      underscored: true,
    }
  );

  return RegistrationEventPass;
};

