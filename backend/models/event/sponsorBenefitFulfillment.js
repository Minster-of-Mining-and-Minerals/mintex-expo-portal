"use strict";
const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class SponsorBenefitFulfillment extends Model {
    static associate(models) {
      SponsorBenefitFulfillment.belongsTo(models.Event, {
        foreignKey: "event_id",
        as: "event",
      });

      SponsorBenefitFulfillment.belongsTo(models.Registration, {
        foreignKey: "registration_id",
        as: "registration",
      });

      if (models.SponsorshipLevel) {
        SponsorBenefitFulfillment.belongsTo(models.SponsorshipLevel, {
          foreignKey: "sponsorship_level_id",
          as: "sponsorshipLevel",
        });
      }

      SponsorBenefitFulfillment.belongsTo(models.User, {
        foreignKey: "assigned_to_user_id",
        as: "assignedTo",
      });

      SponsorBenefitFulfillment.belongsTo(models.User, {
        foreignKey: "verified_by_user_id",
        as: "verifiedBy",
      });
    }
  }

  SponsorBenefitFulfillment.init(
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
      registration_id: {
        type: DataTypes.UUID,
        allowNull: false,
      },
      sponsorship_level_id: {
        type: DataTypes.UUID,
        allowNull: true,
      },
      sponsor_name: {
        type: DataTypes.STRING(255),
        allowNull: false,
      },
      benefit_name: {
        type: DataTypes.STRING(255),
        allowNull: false,
      },
      benefit_category: {
        type: DataTypes.STRING(50),
        allowNull: false,
        defaultValue: "BRANDING", // BRANDING, BOOTH, SPEAKING, PROMOTION, PASSES, OTHER
      },
      assigned_to_user_id: {
        type: DataTypes.UUID,
        allowNull: true,
      },
      deadline_date: {
        type: DataTypes.DATEONLY,
        allowNull: true,
      },
      status: {
        type: DataTypes.STRING(50),
        allowNull: false,
        defaultValue: "PENDING", // PENDING, IN_PROGRESS, SUBMITTED_FOR_REVIEW, VERIFIED, COMPLETED, CANCELLED
      },
      evidence_url: {
        type: DataTypes.STRING(500),
        allowNull: true,
      },
      evidence_notes: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      verified_by_user_id: {
        type: DataTypes.UUID,
        allowNull: true,
      },
      verified_at: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      notes: {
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
      modelName: "SponsorBenefitFulfillment",
      tableName: "sponsor_benefit_fulfillments",
      timestamps: true,
      createdAt: "created_at",
      updatedAt: "updated_at",
      underscored: true,
    }
  );

  return SponsorBenefitFulfillment;
};

