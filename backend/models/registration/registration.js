"use strict";
const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class Registration extends Model {
    static associate(models) {
      Registration.belongsTo(models.RegistrationCard, {
        foreignKey: "registration_card_id",
        as: "card",
      });

      Registration.belongsTo(models.RegistrationForm, {
        foreignKey: "form_id",
        as: "form",
      });

      Registration.belongsTo(models.RegistrationFormVersion, {
        foreignKey: "form_version_id",
        as: "formVersion",
      });

      Registration.belongsTo(models.User, {
        foreignKey: "reviewed_by",
        as: "reviewer",
      });

      Registration.belongsTo(models.SponsorshipLevel, {
        foreignKey: "sponsorship_level_id",
        as: "sponsorshipLevel",
      });

      Registration.hasMany(models.SponsorshipPayment, {
        foreignKey: "registration_id",
        as: "payments",
      });

      Registration.hasMany(models.RegistrationResponse, {
        foreignKey: "registration_id",
        as: "responses",
      });

      Registration.hasMany(models.RegistrationFile, {
        foreignKey: "registration_id",
        as: "files",
      });

      Registration.belongsTo(models.ExhibitionSlot, {
        foreignKey: "requested_slot_id",
        as: "requestedSlot",
      });

      Registration.hasOne(models.CompanyExhibitionAllocation, {
        foreignKey: "registration_id",
        as: "exhibitionAllocation",
      });

      Registration.hasOne(models.CompanyExhibitionProfile, {
        foreignKey: "registration_id",
        as: "exhibitionProfile",
      });

      Registration.hasOne(models.RegistrationEventPass, {
        foreignKey: "registration_id",
        as: "eventPass",
      });

      Registration.hasMany(models.EventCheckIn, {
        foreignKey: "registration_id",
        as: "checkIns",
      });

      Registration.hasMany(models.B2BMeeting, {
        foreignKey: "requester_registration_id",
        as: "sentMeetings",
      });

      Registration.hasMany(models.B2BMeeting, {
        foreignKey: "target_registration_id",
        as: "receivedMeetings",
      });
    }
  }

  Registration.init(
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      reference_number: {
        type: DataTypes.STRING(50),
        allowNull: false,
        unique: true,
      },
      registration_card_id: {
        type: DataTypes.UUID,
        allowNull: false,
      },
      form_id: {
        type: DataTypes.UUID,
        allowNull: false,
      },
      form_version_id: {
        type: DataTypes.UUID,
        allowNull: false,
      },
      version_number: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 1,
      },
      status: {
        type: DataTypes.STRING(50),
        allowNull: false,
        defaultValue: "SUBMITTED", // SUBMITTED, UNDER_REVIEW, APPROVED, REJECTED, CANCELLED
      },
      applicant_name: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      applicant_email: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      applicant_phone: {
        type: DataTypes.STRING(50),
        allowNull: true,
      },
      applicant_company: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      notes: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      reviewed_by: {
        type: DataTypes.UUID,
        allowNull: true,
      },
      reviewed_at: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      sponsorship_level_id: {
        type: DataTypes.UUID,
        allowNull: true,
      },
      required_amount_snapshot: {
        type: DataTypes.DECIMAL(14, 2),
        allowNull: true,
      },
      currency_snapshot: {
        type: DataTypes.STRING(10),
        allowNull: true,
        defaultValue: "ETB",
      },
      payment_terms_snapshot: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      payment_status: {
        type: DataTypes.STRING(50),
        allowNull: false,
        defaultValue: "NOT_PAID", // NOT_PAID, PARTIALLY_PAID, PAID, PAYMENT_PENDING, PAYMENT_VERIFICATION_REQUIRED, REFUNDED
      },
      payment_reference: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      // Booth the exhibitor selected on the registration form (held as RESERVED until review)
      requested_slot_id: {
        type: DataTypes.UUID,
        allowNull: true,
      },
      submitted_at: {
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
      modelName: "Registration",
      tableName: "registrations",
      timestamps: true,
      createdAt: "created_at",
      updatedAt: "updated_at",
      underscored: true,
    }
  );

  return Registration;
};

