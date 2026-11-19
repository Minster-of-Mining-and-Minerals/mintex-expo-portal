"use strict";
const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class RegistrationCard extends Model {
    static associate(models) {
      RegistrationCard.belongsTo(models.RegistrationForm, {
        foreignKey: "form_id",
        as: "form",
      });

      RegistrationCard.belongsTo(models.RegistrationFormVersion, {
        foreignKey: "assigned_form_version_id",
        as: "assignedVersion",
      });

      RegistrationCard.belongsTo(models.User, {
        foreignKey: "created_by",
        as: "creator",
      });

      RegistrationCard.hasMany(models.Registration, {
        foreignKey: "registration_card_id",
        as: "submissions",
      });
    }
  }

  RegistrationCard.init(
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      title: {
        type: DataTypes.STRING(255),
        allowNull: false,
      },
      slug: {
        type: DataTypes.STRING(255),
        allowNull: false,
        unique: true,
      },
      short_description: {
        type: DataTypes.STRING(500),
        allowNull: true,
      },
      detailed_description: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      icon: {
        type: DataTypes.STRING(100),
        allowNull: false,
        defaultValue: "ClipboardList",
      },
      image_url: {
        type: DataTypes.STRING(500),
        allowNull: true,
      },
      badge_text: {
        type: DataTypes.STRING(100),
        allowNull: true,
      },
      form_id: {
        type: DataTypes.UUID,
        allowNull: true,
      },
      assigned_form_version_id: {
        type: DataTypes.UUID,
        allowNull: true,
      },
      opening_date: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      closing_date: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      capacity: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      display_order: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      status: {
        type: DataTypes.STRING(50),
        allowNull: false,
        defaultValue: "DRAFT", // DRAFT, PUBLISHED, UNPUBLISHED, ARCHIVED
      },
      created_by: {
        type: DataTypes.UUID,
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
      modelName: "RegistrationCard",
      tableName: "registration_cards",
      timestamps: true,
      createdAt: "created_at",
      updatedAt: "updated_at",
      underscored: true,
    }
  );

  return RegistrationCard;
};

