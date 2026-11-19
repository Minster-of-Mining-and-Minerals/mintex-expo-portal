"use strict";
const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class SponsorshipLevel extends Model {
    static associate(models) {
      SponsorshipLevel.hasMany(models.SponsorshipBenefit, {
        foreignKey: "sponsorship_level_id",
        as: "benefits",
        onDelete: "CASCADE",
      });

      SponsorshipLevel.hasMany(models.Registration, {
        foreignKey: "sponsorship_level_id",
        as: "applications",
      });

      SponsorshipLevel.belongsTo(models.User, {
        foreignKey: "created_by",
        as: "creator",
      });

      SponsorshipLevel.belongsTo(models.User, {
        foreignKey: "updated_by",
        as: "updater",
      });
    }
  }

  SponsorshipLevel.init(
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      name: {
        type: DataTypes.STRING(255),
        allowNull: false,
      },
      slug: {
        type: DataTypes.STRING(255),
        allowNull: false,
        unique: true,
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      detailed_description: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      icon: {
        type: DataTypes.STRING(100),
        allowNull: false,
        defaultValue: "Award",
      },
      badge_text: {
        type: DataTypes.STRING(100),
        allowNull: true,
      },
      color_scheme: {
        type: DataTypes.STRING(100),
        allowNull: true,
        defaultValue: "gold",
      },
      amount: {
        type: DataTypes.DECIMAL(14, 2),
        allowNull: false,
        defaultValue: 0.0,
      },
      currency: {
        type: DataTypes.STRING(10),
        allowNull: false,
        defaultValue: "ETB",
      },
      payment_terms: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      deposit_amount: {
        type: DataTypes.DECIMAL(14, 2),
        allowNull: true,
        defaultValue: 0.0,
      },
      display_order: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 1,
      },
      is_featured: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      status: {
        type: DataTypes.STRING(50),
        allowNull: false,
        defaultValue: "DRAFT", // DRAFT, PUBLISHED, UNPUBLISHED, ARCHIVED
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
      created_by: {
        type: DataTypes.UUID,
        allowNull: true,
      },
      updated_by: {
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
      modelName: "SponsorshipLevel",
      tableName: "sponsorship_levels",
      timestamps: true,
      createdAt: "created_at",
      updatedAt: "updated_at",
      underscored: true,
    }
  );

  return SponsorshipLevel;
};

