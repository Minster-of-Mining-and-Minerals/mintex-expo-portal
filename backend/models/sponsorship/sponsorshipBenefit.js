"use strict";
const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class SponsorshipBenefit extends Model {
    static associate(models) {
      SponsorshipBenefit.belongsTo(models.SponsorshipLevel, {
        foreignKey: "sponsorship_level_id",
        as: "level",
      });
    }
  }

  SponsorshipBenefit.init(
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      sponsorship_level_id: {
        type: DataTypes.UUID,
        allowNull: false,
      },
      title: {
        type: DataTypes.STRING(255),
        allowNull: false,
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      icon: {
        type: DataTypes.STRING(100),
        allowNull: true,
      },
      display_order: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 1,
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
      modelName: "SponsorshipBenefit",
      tableName: "sponsorship_level_benefits",
      timestamps: true,
      createdAt: "created_at",
      updatedAt: "updated_at",
      underscored: true,
    }
  );

  return SponsorshipBenefit;
};

