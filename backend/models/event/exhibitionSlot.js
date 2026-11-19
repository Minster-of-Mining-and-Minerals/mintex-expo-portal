"use strict";
const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class ExhibitionSlot extends Model {
    static associate(models) {
      ExhibitionSlot.belongsTo(models.Event, {
        foreignKey: "event_id",
        as: "event",
      });

      ExhibitionSlot.belongsTo(models.ExhibitionArea, {
        foreignKey: "exhibition_area_id",
        as: "area",
      });

      ExhibitionSlot.hasOne(models.CompanyExhibitionAllocation, {
        foreignKey: "exhibition_slot_id",
        as: "allocation",
      });

      ExhibitionSlot.hasMany(models.CompanyExhibitionAllocation, {
        foreignKey: "exhibition_slot_id",
        as: "allocationHistory",
      });
    }
  }

  ExhibitionSlot.init(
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
      exhibition_area_id: {
        type: DataTypes.UUID,
        allowNull: false,
      },
      slot_code: {
        type: DataTypes.STRING(100),
        allowNull: false,
      },
      slot_name: {
        type: DataTypes.STRING(255),
        allowNull: false,
      },
      dimensions: {
        type: DataTypes.STRING(100),
        allowNull: true,
        defaultValue: "3m x 3m",
      },
      area_sqm: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
        defaultValue: 9.0,
      },
      slot_type: {
        type: DataTypes.STRING(100),
        allowNull: false,
        defaultValue: "Standard Booth", // Standard Booth, Premium Booth, Large Space, Outdoor, Custom
      },
      price: {
        type: DataTypes.DECIMAL(15, 2),
        allowNull: false,
        defaultValue: 0.0,
      },
      currency: {
        type: DataTypes.STRING(10),
        allowNull: false,
        defaultValue: "ETB",
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      status: {
        type: DataTypes.STRING(50),
        allowNull: false,
        defaultValue: "AVAILABLE", // AVAILABLE, RESERVED, ALLOCATED, OCCUPIED, UNAVAILABLE, MAINTENANCE
      },
      grid_x: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      grid_y: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      width: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 1,
      },
      height: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 1,
      },
    },
    {
      sequelize,
      modelName: "ExhibitionSlot",
      tableName: "exhibition_slots",
      timestamps: true,
      createdAt: "created_at",
      updatedAt: "updated_at",
      underscored: true,
    }
  );

  return ExhibitionSlot;
};

