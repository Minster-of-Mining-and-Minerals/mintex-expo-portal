"use strict";
const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class SponsorshipPayment extends Model {
    static associate(models) {
      SponsorshipPayment.belongsTo(models.Registration, {
        foreignKey: "registration_id",
        as: "registration",
      });

      SponsorshipPayment.belongsTo(models.SponsorshipLevel, {
        foreignKey: "sponsorship_level_id",
        as: "level",
      });

      SponsorshipPayment.belongsTo(models.User, {
        foreignKey: "verified_by",
        as: "verifier",
      });
    }
  }

  SponsorshipPayment.init(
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
      sponsorship_level_id: {
        type: DataTypes.UUID,
        allowNull: true,
      },
      amount: {
        type: DataTypes.DECIMAL(14, 2),
        allowNull: false,
      },
      currency: {
        type: DataTypes.STRING(10),
        allowNull: false,
        defaultValue: "ETB",
      },
      payment_method: {
        type: DataTypes.STRING(100),
        allowNull: false,
        defaultValue: "Bank Transfer",
      },
      transaction_reference: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      payment_status: {
        type: DataTypes.STRING(50),
        allowNull: false,
        defaultValue: "PENDING", // PENDING, VERIFIED, REJECTED
      },
      receipt_url: {
        type: DataTypes.STRING(500),
        allowNull: true,
      },
      notes: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      verified_by: {
        type: DataTypes.UUID,
        allowNull: true,
      },
      verified_at: {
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
      modelName: "SponsorshipPayment",
      tableName: "sponsorship_payments",
      timestamps: true,
      createdAt: "created_at",
      updatedAt: "updated_at",
      underscored: true,
    }
  );

  return SponsorshipPayment;
};

